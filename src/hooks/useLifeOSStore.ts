import { useCallback, useEffect, useRef, useState } from 'react';
import {
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { createInitialData } from '../data/initialData';
import { getReadableForeground, PRESET_MODE_PALETTES, THEME_PRESETS, WIDGET_CATALOG } from '../data/themes';
import { auth, googleProvider } from '../lib/firebase';
import {
  ensureUserWorkspaceSeeded,
  fsCreateGoal,
  fsCreateHabit,
  fsCreateNote,
  fsCreateReadingItem,
  fsCreateScheduleBlock,
  fsCreateTask,
  fsCreateTransaction,
  fsCreateWidget,
  fsDeleteGoal,
  fsDeleteHabit,
  fsDeleteNote,
  fsDeleteReadingItem,
  fsDeleteScheduleBlock,
  fsDeleteTask,
  fsDeleteTransaction,
  fsReorderWidgets,
  fsUpdateGoalMilestones,
  fsUpdateHabitDates,
  fsUpdateNote,
  fsUpdateReadingProgress,
  fsUpdateScheduleBlock,
  fsUpdateTask,
  fsUpdateWidget,
  fsUpdateWorkspaceField,
  fsUpsertMoodLog,
  mergeLocalWorkspaceIntoCloud,
  replaceCloudWorkspace,
  sanitizeCountdownForFirestore,
  sanitizeThemeForFirestore,
  subscribeToUserWorkspace,
} from '../lib/firestoreSync';
import {
  loadLocalWorkspaceSync,
  loadWorkspaceFromIndexedDB,
  mergeWithDefaults,
  saveLocalWorkspaceSync,
  saveWorkspaceToIndexedDB,
} from '../lib/localBackup';
import type {
  BudgetTransaction,
  CountdownTarget,
  GoalItem,
  HabitItem,
  LifeOSData,
  MoodLabel,
  NoteDocument,
  ReadingItem,
  ScheduleBlock,
  TaskItem,
  TaskPriority,
  ThemePresetId,
  ThemeSettings,
  WidgetInstance,
  WidgetSpan,
  WidgetType,
} from '../types/lifeos';
import { getTodayISO } from '../utils/dates';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

const LAST_SYNCED_UID_KEY = 'lifeos_last_synced_uid_v1';

function readLastSyncedUid(): string | null {
  try {
    return localStorage.getItem(LAST_SYNCED_UID_KEY);
  } catch {
    return null;
  }
}

function writeLastSyncedUid(uid: string | null): void {
  try {
    if (uid) {
      localStorage.setItem(LAST_SYNCED_UID_KEY, uid);
    } else {
      localStorage.removeItem(LAST_SYNCED_UID_KEY);
    }
  } catch {
    // Ignore storage restriction errors
  }
}

function hasAnyLocalContent(data: LifeOSData): boolean {
  return (
    data.tasks.length > 0 ||
    data.notes.length > 0 ||
    data.habits.length > 0 ||
    data.goals.length > 0 ||
    data.schedule.length > 0 ||
    data.transactions.length > 0 ||
    data.readingList.length > 0 ||
    data.moodLogs.length > 0 ||
    data.monthlyBudgetLimit > 0 ||
    data.focusSessionsCompleted > 0 ||
    data.countdown.title.trim().length > 0
  );
}

function formatSyncError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  const lower = message.toLowerCase();
  if (lower.includes('quota exceeded') || lower.includes('resource-exhausted')) {
    return 'Cloud sync paused: Firebase daily quota reached. Your data remains saved on this device.';
  }
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'Cloud sync was blocked by Firestore permissions. Your changes are still saved locally.';
  }
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
    return 'Offline right now — changes are saved locally and will sync automatically when back online.';
  }
  return 'Could not reach Firebase right now. Your changes are safely saved on this device.';
}

export function useLifeOSStore() {
  const initialLoad = useRef(loadLocalWorkspaceSync());
  const [data, setData] = useState<LifeOSData>(() => initialLoad.current.data);
  const dataRef = useRef<LifeOSData>(data);
  dataRef.current = data;

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [showLoginTransition, setShowLoginTransition] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncRetryNonce, setSyncRetryNonce] = useState(0);

  const activeUidRef = useRef<string | null>(null);
  const authReadyRef = useRef(false);
  const cloudReadyRef = useRef(false);
  const explicitSignInPendingRef = useRef(false);
  const hasLocalMutationRef = useRef(false);
  const cloudWidgetIdsRef = useRef<Set<string>>(new Set());

  // Causal write serializer & pre-ready queue so fast post-reload edits are never dropped
  const pendingCloudOpsRef = useRef<Array<(uid: string) => Promise<void>>>([]);
  const cloudOpChainRef = useRef<Promise<void>>(Promise.resolve());

  // Debounce trackers for rapid typing / slider adjustments
  const pendingNoteWritesRef = useRef<
    Map<
      string,
      {
        timer: number;
        patch: Partial<Pick<NoteDocument, 'title' | 'folder' | 'content' | 'checklist'>>;
      }
    >
  >(new Map());
  const pendingThemeWriteRef = useRef<{ timer: number; theme: ThemeSettings } | null>(null);

  const commitData = useCallback((updater: (prev: LifeOSData) => LifeOSData, markUserEdit = true) => {
    if (markUserEdit) {
      hasLocalMutationRef.current = true;
    }
    setData((prev) => {
      const next = updater(prev);
      dataRef.current = next;
      // Write synchronously to localStorage so an immediate refresh/shutdown never drops edits
      saveLocalWorkspaceSync(next);
      return next;
    });
  }, []);

  const executeSerializedOp = useCallback((uid: string, op: (activeUid: string) => Promise<void>) => {
    setSyncStatus('syncing');
    cloudOpChainRef.current = cloudOpChainRef.current
      .then(() => op(uid))
      .then(() => {
        if (activeUidRef.current === uid) {
          setSyncStatus('synced');
          setSyncError(null);
        }
      })
      .catch((error) => {
        if (activeUidRef.current === uid) {
          setSyncStatus('error');
          setSyncError(formatSyncError(error));
        }
      });
  }, []);

  const enqueueCloudOp = useCallback(
    (op: (uid: string) => Promise<void>) => {
      const uid = activeUidRef.current;
      if (uid && cloudReadyRef.current) {
        executeSerializedOp(uid, op);
        return;
      }
      // Queue if signed-in bootstrap is in flight OR auth hasn't resolved yet on initial page load
      if (uid || !authReadyRef.current) {
        pendingCloudOpsRef.current.push(op);
      }
    },
    [executeSerializedOp]
  );

  const drainPendingCloudOps = useCallback(
    (uid: string) => {
      const queued = pendingCloudOpsRef.current.splice(0, pendingCloudOpsRef.current.length);
      queued.forEach((op) => {
        executeSerializedOp(uid, op);
      });
    },
    [executeSerializedOp]
  );

  const flushPendingCloudWrites = useCallback(() => {
    const uid = activeUidRef.current;
    if (!uid || !cloudReadyRef.current) return;

    pendingNoteWritesRef.current.forEach((entry, noteId) => {
      window.clearTimeout(entry.timer);
      executeSerializedOp(uid, (activeUid) => fsUpdateNote(activeUid, noteId, entry.patch));
    });
    pendingNoteWritesRef.current.clear();

    if (pendingThemeWriteRef.current) {
      window.clearTimeout(pendingThemeWriteRef.current.timer);
      const latestTheme = sanitizeThemeForFirestore(pendingThemeWriteRef.current.theme);
      pendingThemeWriteRef.current = null;
      executeSerializedOp(uid, (activeUid) => fsUpdateWorkspaceField(activeUid, { theme: latestTheme }));
    }
  }, [executeSerializedOp]);

  // Recover from IndexedDB if localStorage was empty on startup
  useEffect(() => {
    if (initialLoad.current.foundInStorage) return;
    let cancelled = false;
    void loadWorkspaceFromIndexedDB().then((restored) => {
      if (cancelled || !restored || hasLocalMutationRef.current || activeUidRef.current) return;
      dataRef.current = restored;
      saveLocalWorkspaceSync(restored);
      setData(restored);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Mirror state changes to localStorage + IndexedDB
  useEffect(() => {
    saveLocalWorkspaceSync(data);
    void saveWorkspaceToIndexedDB(data);
  }, [data]);

  // Flush local storage + debounced cloud writes on refresh / tab hide / shutdown
  useEffect(() => {
    const handleFlush = () => {
      saveLocalWorkspaceSync(dataRef.current);
      flushPendingCloudWrites();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        handleFlush();
      }
    };
    window.addEventListener('pagehide', handleFlush);
    window.addEventListener('beforeunload', handleFlush);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', handleFlush);
      window.removeEventListener('beforeunload', handleFlush);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [flushPendingCloudWrites]);

  // Subscribe to Firebase Auth & real-time Firestore workspace
  useEffect(() => {
    let unsubWorkspace: (() => void) | null = null;
    let cancelled = false;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubWorkspace) {
        unsubWorkspace();
        unsubWorkspace = null;
      }

      authReadyRef.current = true;

      if (!firebaseUser) {
        activeUidRef.current = null;
        cloudReadyRef.current = false;
        pendingCloudOpsRef.current = [];
        cloudWidgetIdsRef.current = new Set();
        setUser(null);
        setAuthReady(true);
        setSyncStatus('local');
        setSyncError(null);
        return;
      }

      const uid = firebaseUser.uid;
      activeUidRef.current = uid;
      cloudReadyRef.current = false;
      if (explicitSignInPendingRef.current) {
        explicitSignInPendingRef.current = false;
        setShowLoginTransition(true);
      }
      setUser(firebaseUser);
      setAuthReady(true);
      setAuthError(null);
      setSyncError(null);

      if (!firebaseUser.emailVerified) {
        setSyncStatus('error');
        setSyncError('Please sign in with a verified Google account to enable Firebase cloud sync.');
        return;
      }

      setSyncStatus('syncing');

      try {
        const lastSyncedUid = readLastSyncedUid();
        const isSameAccountReload = lastSyncedUid === uid;
        const wasNewlySeeded = await ensureUserWorkspaceSeeded(uid, dataRef.current);
        if (cancelled || activeUidRef.current !== uid) return;

        // If signing in from a signed-out guest session into an existing cloud account,
        // preserve any local notes/goals/schedule/budget/tasks by merging them into Firestore.
        if (!wasNewlySeeded && !isSameAccountReload && hasAnyLocalContent(dataRef.current)) {
          await mergeLocalWorkspaceIntoCloud(uid, dataRef.current);
          if (cancelled || activeUidRef.current !== uid) return;
        }

        writeLastSyncedUid(uid);
        cloudReadyRef.current = true;

        // Flush any quick edits the user made right after reload while auth was bootstrapping
        drainPendingCloudOps(uid);

        unsubWorkspace = subscribeToUserWorkspace(uid, {
          onWorkspaceDoc: (patch) => {
            commitData(
              (prev) => ({
                ...prev,
                theme:
                  patch.theme && !pendingThemeWriteRef.current
                    ? { ...prev.theme, ...patch.theme }
                    : prev.theme,
                activeNoteId: patch.activeNoteId ?? prev.activeNoteId,
                monthlyBudgetLimit: patch.monthlyBudgetLimit ?? prev.monthlyBudgetLimit,
                focusSessionsCompleted: patch.focusSessionsCompleted ?? prev.focusSessionsCompleted,
                countdown: patch.countdown ?? prev.countdown,
              }),
              false
            );
            setSyncStatus('synced');
            setSyncError(null);
          },
          onTasks: (tasks) => {
            commitData((prev) => ({ ...prev, tasks }), false);
            setSyncStatus('synced');
          },
          onNotes: (cloudNotes) => {
            commitData((prev) => {
              if (cloudNotes.length === 0) {
                return {
                  ...prev,
                  notes: [],
                  activeNoteId: '',
                };
              }
              const mergedNotes = cloudNotes.map((cn) => {
                const pending = pendingNoteWritesRef.current.get(cn.id);
                if (!pending) return cn;
                const localVersion = prev.notes.find((n) => n.id === cn.id);
                return localVersion ? { ...cn, ...localVersion } : cn;
              });
              const activeValid = mergedNotes.some((n) => n.id === prev.activeNoteId);
              return {
                ...prev,
                notes: mergedNotes,
                activeNoteId: activeValid ? prev.activeNoteId : mergedNotes[0].id,
              };
            }, false);
            setSyncStatus('synced');
          },
          onWidgets: (cloudWidgets) => {
            if (cloudWidgets.length === 0) return;
            cloudWidgetIdsRef.current = new Set(cloudWidgets.map((w) => w.id));
            commitData((prev) => {
              const missingCatalogWidgets: WidgetInstance[] = WIDGET_CATALOG.filter(
                (meta) => !cloudWidgets.some((cw) => cw.type === meta.type)
              ).map((meta) => ({
                id: `w-${meta.type}`,
                type: meta.type,
                title: meta.defaultTitle,
                span: meta.defaultSpan,
                visible: false,
              }));
              return {
                ...prev,
                widgets: [...cloudWidgets, ...missingCatalogWidgets],
              };
            }, false);
            setSyncStatus('synced');
          },
          onHabits: (habits) => {
            commitData((prev) => ({ ...prev, habits }), false);
            setSyncStatus('synced');
          },
          onGoals: (goals) => {
            commitData((prev) => ({ ...prev, goals }), false);
            setSyncStatus('synced');
          },
          onSchedule: (schedule) => {
            commitData((prev) => ({ ...prev, schedule }), false);
            setSyncStatus('synced');
          },
          onTransactions: (transactions) => {
            commitData((prev) => ({ ...prev, transactions }), false);
            setSyncStatus('synced');
          },
          onReadingList: (readingList) => {
            commitData((prev) => ({ ...prev, readingList }), false);
            setSyncStatus('synced');
          },
          onMoodLogs: (moodLogs) => {
            commitData((prev) => ({ ...prev, moodLogs }), false);
            setSyncStatus('synced');
          },
          onError: (err) => {
            setSyncStatus('error');
            setSyncError(formatSyncError(err));
          },
        });
      } catch (err) {
        if (!cancelled) {
          setSyncStatus('error');
          setSyncError(formatSyncError(err));
        }
      }
    });

    return () => {
      cancelled = true;
      if (unsubWorkspace) unsubWorkspace();
      unsubAuth();
    };
  }, [commitData, drainPendingCloudOps, syncRetryNonce]);

  // Apply live CSS variables & dark class to documentElement whenever theme changes
  useEffect(() => {
    const root = document.documentElement;
    const t = data.theme;

    if (t.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const scaleMap = { compact: '0.93', default: '1', comfortable: '1.07' };
    const shadowValue =
      t.surfaceStyle === 'elevated'
        ? t.isDark
          ? '0 10px 28px -12px rgba(0, 0, 0, 0.55)'
          : '0 8px 24px -10px rgba(24, 24, 27, 0.08)'
        : 'none';
    const borderWidth = t.surfaceStyle === 'bordered' ? '1px' : t.surfaceStyle === 'elevated' ? '1px' : '0px';

    root.style.setProperty('--los-bg', t.bg);
    root.style.setProperty('--los-surface', t.surfaceStyle === 'flat' ? t.surfaceMuted : t.surface);
    root.style.setProperty('--los-surface-muted', t.surfaceMuted);
    root.style.setProperty('--los-sidebar', t.sidebar);
    root.style.setProperty('--los-border', t.border);
    root.style.setProperty('--los-text', t.text);
    root.style.setProperty('--los-text-muted', t.textMuted);
    root.style.setProperty('--los-accent', t.accent);
    root.style.setProperty('--los-accent-fg', getReadableForeground(t.accent));
    root.style.setProperty('--los-accent-soft', `color-mix(in srgb, ${t.accent} 13%, transparent)`);
    root.style.setProperty('--los-radius', `${t.radius}px`);
    root.style.setProperty('--los-radius-sm', `${Math.max(2, Math.round(t.radius * 0.6))}px`);
    root.style.setProperty('--los-font-display', t.displayFont);
    root.style.setProperty('--los-font-body', t.bodyFont);
    root.style.setProperty('--los-font-mono', t.monoFont);
    root.style.setProperty('--los-font-scale', scaleMap[t.fontScale]);
    root.style.setProperty('--los-shadow', shadowValue);
    root.style.setProperty('--los-border-width', borderWidth);
  }, [data.theme]);

  // Auth actions
  const signInWithGoogle = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    explicitSignInPendingRef.current = true;
    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      explicitSignInPendingRef.current = false;
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError('Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.');
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        setAuthError('This domain is not authorized in Firebase Auth settings yet.');
        return;
      }
      setAuthError('Sign-in could not complete. Please allow pop-ups and try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const dismissLoginTransition = useCallback(() => {
    setShowLoginTransition(false);
  }, []);

  const signOutUser = async () => {
    flushPendingCloudWrites();
    explicitSignInPendingRef.current = false;
    setShowLoginTransition(false);
    setAuthError(null);
    setSyncError(null);
    // Give any final pending Firestore write a short window to finish before signing out
    await Promise.race([
      cloudOpChainRef.current.catch(() => {}),
      new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
    ]);
    try {
      writeLastSyncedUid(null);
      await signOut(auth);
    } catch {
      setAuthError('Could not sign out right now.');
    }
  };

  const retrySync = () => {
    setSyncError(null);
    setSyncRetryNonce((n) => n + 1);
  };

  const clearAuthError = () => {
    setAuthError(null);
  };

  // Theme actions
  const scheduleThemeSync = (nextTheme: ThemeSettings, immediate = false) => {
    if (!activeUidRef.current && authReadyRef.current) return;

    if (pendingThemeWriteRef.current) {
      window.clearTimeout(pendingThemeWriteRef.current.timer);
      pendingThemeWriteRef.current = null;
    }

    const sanitized = sanitizeThemeForFirestore(nextTheme);
    if (immediate) {
      enqueueCloudOp((uid) => fsUpdateWorkspaceField(uid, { theme: sanitized }));
      return;
    }

    const timer = window.setTimeout(() => {
      pendingThemeWriteRef.current = null;
      enqueueCloudOp((uid) => fsUpdateWorkspaceField(uid, { theme: sanitized }));
    }, 300);
    pendingThemeWriteRef.current = { timer, theme: sanitized };
  };

  const applyThemePreset = (presetId: ThemePresetId) => {
    const preset = THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const nextTheme: ThemeSettings = {
      ...preset.settings,
      animationsEnabled: dataRef.current.theme.animationsEnabled,
      workspaceName: dataRef.current.theme.workspaceName,
      userName: dataRef.current.theme.userName,
    };
    commitData((prev) => ({ ...prev, theme: nextTheme }));
    scheduleThemeSync(nextTheme, true);
  };

  const updateTheme = (patch: Partial<ThemeSettings>) => {
    const nextTheme: ThemeSettings = { ...dataRef.current.theme, ...patch };
    commitData((prev) => ({ ...prev, theme: nextTheme }));
    scheduleThemeSync(nextTheme, false);
  };

  const toggleDarkMode = (nextDark?: boolean) => {
    const prevTheme = dataRef.current.theme;
    const targetDark = typeof nextDark === 'boolean' ? nextDark : !prevTheme.isDark;
    const presetPalettes = PRESET_MODE_PALETTES[prevTheme.presetId] ?? PRESET_MODE_PALETTES.editorial;
    const palette = targetDark ? presetPalettes.dark : presetPalettes.light;
    document.documentElement.classList.toggle('dark', targetDark);
    const nextTheme: ThemeSettings = {
      ...prevTheme,
      isDark: targetDark,
      ...palette,
    };
    commitData((prev) => ({ ...prev, theme: nextTheme }));
    scheduleThemeSync(nextTheme, true);
  };

  // Widget actions
  const toggleWidgetVisibility = (type: WidgetType) => {
    const prevWidgets = dataRef.current.widgets;
    const existing = prevWidgets.find((w) => w.type === type);

    if (existing) {
      const nextVisible = !existing.visible;
      const updatedWidget = { ...existing, visible: nextVisible };
      const orderIdx = Math.max(0, prevWidgets.findIndex((w) => w.id === existing.id));
      commitData((prev) => ({
        ...prev,
        widgets: prev.widgets.map((w) => (w.id === existing.id ? updatedWidget : w)),
      }));
      enqueueCloudOp(async (uid) => {
        if (cloudWidgetIdsRef.current.has(existing.id)) {
          await fsUpdateWidget(uid, existing.id, { visible: nextVisible });
        } else {
          cloudWidgetIdsRef.current.add(existing.id);
          await fsCreateWidget(uid, updatedWidget, orderIdx);
        }
      });
      return;
    }

    const meta = WIDGET_CATALOG.find((c) => c.type === type);
    if (!meta) return;
    const newWidget: WidgetInstance = {
      id: `w-${type}-${Date.now()}`,
      type,
      title: meta.defaultTitle,
      span: meta.defaultSpan,
      visible: true,
    };
    const nextOrder = prevWidgets.length;
    commitData((prev) => ({
      ...prev,
      widgets: [...prev.widgets, newWidget],
    }));
    enqueueCloudOp(async (uid) => {
      cloudWidgetIdsRef.current.add(newWidget.id);
      await fsCreateWidget(uid, newWidget, nextOrder);
    });
  };

  const hideWidget = (widgetId: string) => {
    commitData((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => (w.id === widgetId ? { ...w, visible: false } : w)),
    }));
    enqueueCloudOp(async (uid) => {
      if (cloudWidgetIdsRef.current.has(widgetId)) {
        await fsUpdateWidget(uid, widgetId, { visible: false });
      }
    });
  };

  const toggleWidgetSpan = (widgetId: string) => {
    const target = dataRef.current.widgets.find((w) => w.id === widgetId);
    if (!target) return;
    const nextSpan = (target.span === 1 ? 2 : 1) as WidgetSpan;
    commitData((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => (w.id === widgetId ? { ...w, span: nextSpan } : w)),
    }));
    enqueueCloudOp(async (uid) => {
      if (cloudWidgetIdsRef.current.has(widgetId)) {
        await fsUpdateWidget(uid, widgetId, { span: nextSpan });
      }
    });
  };

  const moveWidget = (widgetId: string, direction: 'up' | 'down') => {
    const prevWidgets = dataRef.current.widgets;
    const visibleWidgets = prevWidgets.filter((w) => w.visible);
    const hiddenWidgets = prevWidgets.filter((w) => !w.visible);
    const idx = visibleWidgets.findIndex((w) => w.id === widgetId);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= visibleWidgets.length) return;
    const nextVisible = [...visibleWidgets];
    const [moved] = nextVisible.splice(idx, 1);
    nextVisible.splice(targetIdx, 0, moved);
    const nextAll = [...nextVisible, ...hiddenWidgets];

    commitData((prev) => ({ ...prev, widgets: nextAll }));
    enqueueCloudOp(async (uid) => {
      const cloudOnly = nextAll.filter((w) => cloudWidgetIdsRef.current.has(w.id));
      if (cloudOnly.length > 0) {
        await fsReorderWidgets(uid, cloudOnly);
      }
    });
  };

  const reorderWidgetsById = (draggedId: string, targetId: string) => {
    if (draggedId === targetId) return;
    const list = [...dataRef.current.widgets];
    const fromIdx = list.findIndex((w) => w.id === draggedId);
    const toIdx = list.findIndex((w) => w.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [item] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, item);

    commitData((prev) => ({ ...prev, widgets: list }));
    enqueueCloudOp(async (uid) => {
      const cloudOnly = list.filter((w) => cloudWidgetIdsRef.current.has(w.id));
      if (cloudOnly.length > 0) {
        await fsReorderWidgets(uid, cloudOnly);
      }
    });
  };

  // Tasks
  const addTask = (title: string, category = 'Personal', priority: TaskPriority = 'Medium', dueDate = getTodayISO()) => {
    const clean = title.trim();
    if (!clean) return;
    const item: TaskItem = {
      id: `t-${Date.now()}`,
      title: clean.slice(0, 300),
      category: (category.trim() || 'Personal').slice(0, 60),
      priority,
      dueDate: dueDate || getTodayISO(),
      completed: false,
      createdAt: getTodayISO(),
    };
    commitData((prev) => ({ ...prev, tasks: [item, ...prev.tasks] }));
    enqueueCloudOp((uid) => fsCreateTask(uid, item));
  };

  const toggleTask = (id: string) => {
    const existing = dataRef.current.tasks.find((t) => t.id === id);
    if (!existing) return;
    const nextCompleted = !existing.completed;
    commitData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: nextCompleted } : t)),
    }));
    enqueueCloudOp((uid) => fsUpdateTask(uid, id, { completed: nextCompleted }));
  };

  const updateTaskPriority = (id: string, priority: TaskPriority) => {
    commitData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, priority } : t)),
    }));
    enqueueCloudOp((uid) => fsUpdateTask(uid, id, { priority }));
  };

  const deleteTask = (id: string) => {
    commitData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    enqueueCloudOp((uid) => fsDeleteTask(uid, id));
  };

  // Habits
  const toggleHabitDate = (habitId: string, isoDate: string) => {
    const habit = dataRef.current.habits.find((h) => h.id === habitId);
    if (!habit) return;
    const exists = habit.completedDates.includes(isoDate);
    const nextDates = exists
      ? habit.completedDates.filter((d) => d !== isoDate)
      : [...habit.completedDates, isoDate];
    commitData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === habitId ? { ...h, completedDates: nextDates } : h)),
    }));
    enqueueCloudOp((uid) => fsUpdateHabitDates(uid, habitId, nextDates));
  };

  const addHabit = (name: string, cadence = 'Daily', targetDaysPerWeek = 7) => {
    const clean = name.trim();
    if (!clean) return;
    const habit: HabitItem = {
      id: `h-${Date.now()}`,
      name: clean.slice(0, 160),
      cadence: (cadence.trim() || 'Daily').slice(0, 80),
      targetDaysPerWeek: Math.min(7, Math.max(1, Math.round(targetDaysPerWeek))),
      completedDates: [],
    };
    commitData((prev) => ({ ...prev, habits: [...prev.habits, habit] }));
    enqueueCloudOp((uid) => fsCreateHabit(uid, habit));
  };

  const deleteHabit = (id: string) => {
    commitData((prev) => ({ ...prev, habits: prev.habits.filter((h) => h.id !== id) }));
    enqueueCloudOp((uid) => fsDeleteHabit(uid, id));
  };

  // Schedule
  const addScheduleBlock = (startTime: string, endTime: string, title: string, area = 'Focus') => {
    const clean = title.trim();
    if (!clean) return;
    const block: ScheduleBlock = {
      id: `s-${Date.now()}`,
      startTime,
      endTime,
      title: clean.slice(0, 200),
      area: (area.trim() || 'Focus').slice(0, 60),
      completed: false,
    };
    commitData((prev) => ({
      ...prev,
      schedule: [...prev.schedule, block].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    }));
    enqueueCloudOp((uid) => fsCreateScheduleBlock(uid, block));
  };

  const toggleScheduleBlock = (id: string) => {
    const block = dataRef.current.schedule.find((s) => s.id === id);
    if (!block) return;
    const nextCompleted = !block.completed;
    commitData((prev) => ({
      ...prev,
      schedule: prev.schedule.map((s) => (s.id === id ? { ...s, completed: nextCompleted } : s)),
    }));
    enqueueCloudOp((uid) => fsUpdateScheduleBlock(uid, id, nextCompleted));
  };

  const deleteScheduleBlock = (id: string) => {
    commitData((prev) => ({ ...prev, schedule: prev.schedule.filter((s) => s.id !== id) }));
    enqueueCloudOp((uid) => fsDeleteScheduleBlock(uid, id));
  };

  // Notes
  const setActiveNoteId = (id: string) => {
    // Flush any pending edits on previous note before switching
    flushPendingCloudWrites();
    commitData((prev) => ({ ...prev, activeNoteId: id }));
    enqueueCloudOp((uid) => fsUpdateWorkspaceField(uid, { activeNoteId: id.slice(0, 128) }));
  };

  const createNote = (title = 'Untitled Note', folder = 'Personal') => {
    flushPendingCloudWrites();
    const newNote: NoteDocument = {
      id: `n-${Date.now()}`,
      title: (title.trim() || 'Untitled Note').slice(0, 200),
      folder: (folder.trim() || 'Personal').slice(0, 80),
      updatedAt: getTodayISO(),
      content: '',
      checklist: [],
    };
    commitData((prev) => ({
      ...prev,
      notes: [newNote, ...prev.notes],
      activeNoteId: newNote.id,
    }));
    enqueueCloudOp(async (uid) => {
      await fsCreateNote(uid, newNote);
      await fsUpdateWorkspaceField(uid, { activeNoteId: newNote.id });
    });
  };

  const updateNote = (id: string, patch: Partial<NoteDocument>) => {
    commitData((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: getTodayISO() } : n)),
    }));

    if (!activeUidRef.current && authReadyRef.current) return;

    const cleanPatch: Partial<Pick<NoteDocument, 'title' | 'folder' | 'content' | 'checklist'>> = {};
    if (patch.title !== undefined) cleanPatch.title = patch.title;
    if (patch.folder !== undefined) cleanPatch.folder = patch.folder;
    if (patch.content !== undefined) cleanPatch.content = patch.content;
    if (patch.checklist !== undefined) cleanPatch.checklist = patch.checklist;

    const prevPending = pendingNoteWritesRef.current.get(id);
    if (prevPending) {
      window.clearTimeout(prevPending.timer);
    }
    const mergedPatch = { ...(prevPending?.patch ?? {}), ...cleanPatch };
    const timer = window.setTimeout(() => {
      pendingNoteWritesRef.current.delete(id);
      enqueueCloudOp((uid) => fsUpdateNote(uid, id, mergedPatch));
    }, 250);
    pendingNoteWritesRef.current.set(id, { timer, patch: mergedPatch });
  };

  const deleteNote = (id: string) => {
    const prevPending = pendingNoteWritesRef.current.get(id);
    if (prevPending) {
      window.clearTimeout(prevPending.timer);
      pendingNoteWritesRef.current.delete(id);
    }

    const remaining = dataRef.current.notes.filter((n) => n.id !== id);
    const nextActiveId =
      remaining.length === 0
        ? ''
        : dataRef.current.activeNoteId === id
          ? remaining[0].id
          : dataRef.current.activeNoteId;

    commitData((prev) => ({
      ...prev,
      notes: remaining,
      activeNoteId: nextActiveId,
    }));

    enqueueCloudOp(async (uid) => {
      await fsDeleteNote(uid, id);
      await fsUpdateWorkspaceField(uid, { activeNoteId: nextActiveId });
    });
  };

  // Budget
  const addTransaction = (label: string, category: string, amount: number, type: 'expense' | 'income' = 'expense') => {
    const clean = label.trim();
    if (!clean || !Number.isFinite(amount) || amount <= 0) return;
    const tx: BudgetTransaction = {
      id: `b-${Date.now()}`,
      label: clean.slice(0, 160),
      category: (category.trim() || 'General').slice(0, 60),
      amount,
      type,
      date: getTodayISO(),
    };
    commitData((prev) => ({ ...prev, transactions: [tx, ...prev.transactions] }));
    enqueueCloudOp((uid) => fsCreateTransaction(uid, tx));
  };

  const deleteTransaction = (id: string) => {
    commitData((prev) => ({ ...prev, transactions: prev.transactions.filter((t) => t.id !== id) }));
    enqueueCloudOp((uid) => fsDeleteTransaction(uid, id));
  };

  const setMonthlyBudgetLimit = (limit: number) => {
    if (!Number.isFinite(limit) || limit <= 0) return;
    const clamped = Math.min(100000000, Math.max(0, limit));
    commitData((prev) => ({ ...prev, monthlyBudgetLimit: clamped }));
    enqueueCloudOp((uid) => fsUpdateWorkspaceField(uid, { monthlyBudgetLimit: clamped }));
  };

  // Reading
  const updateReadingProgress = (id: string, delta: number) => {
    const item = dataRef.current.readingList.find((r) => r.id === id);
    if (!item) return;
    const next = Math.max(0, Math.min(item.totalUnits, Math.round(item.currentUnit + delta)));
    commitData((prev) => ({
      ...prev,
      readingList: prev.readingList.map((r) => (r.id === id ? { ...r, currentUnit: next } : r)),
    }));
    enqueueCloudOp((uid) => fsUpdateReadingProgress(uid, id, next));
  };

  const addReadingItem = (title: string, author: string, kind: ReadingItem['kind'], totalUnits: number) => {
    const clean = title.trim();
    if (!clean || totalUnits <= 0) return;
    const item: ReadingItem = {
      id: `r-${Date.now()}`,
      title: clean.slice(0, 200),
      author: (author.trim() || 'Unknown').slice(0, 120),
      kind,
      currentUnit: 0,
      totalUnits: Math.max(1, Math.min(100000, Math.round(totalUnits))),
      unitLabel: kind === 'Course' ? 'lessons' : 'pages',
    };
    commitData((prev) => ({ ...prev, readingList: [item, ...prev.readingList] }));
    enqueueCloudOp((uid) => fsCreateReadingItem(uid, item));
  };

  const deleteReadingItem = (id: string) => {
    commitData((prev) => ({ ...prev, readingList: prev.readingList.filter((r) => r.id !== id) }));
    enqueueCloudOp((uid) => fsDeleteReadingItem(uid, id));
  };

  // Mood
  const logTodayMood = (mood: MoodLabel, note: string) => {
    const today = getTodayISO();
    const entry = { date: today, mood, note: note.slice(0, 1000) };
    commitData((prev) => {
      const exists = prev.moodLogs.some((m) => m.date === today);
      const nextLogs = exists
        ? prev.moodLogs.map((m) => (m.date === today ? entry : m))
        : [...prev.moodLogs, entry];
      return { ...prev, moodLogs: nextLogs.slice(-14) };
    });
    enqueueCloudOp((uid) => fsUpsertMoodLog(uid, entry));
  };

  // Countdown & Focus
  const updateCountdown = (patch: Partial<CountdownTarget>) => {
    const nextCountdown = sanitizeCountdownForFirestore({
      ...dataRef.current.countdown,
      ...patch,
    });
    commitData((prev) => ({ ...prev, countdown: nextCountdown }));
    enqueueCloudOp((uid) => fsUpdateWorkspaceField(uid, { countdown: nextCountdown }));
  };

  const incrementFocusSession = () => {
    const nextCount = Math.min(1000000, dataRef.current.focusSessionsCompleted + 1);
    commitData((prev) => ({ ...prev, focusSessionsCompleted: nextCount }));
    enqueueCloudOp((uid) => fsUpdateWorkspaceField(uid, { focusSessionsCompleted: nextCount }));
  };

  // Goals & Milestones
  const addGoal = (title: string, category = 'Personal', targetDate = getTodayISO()) => {
    const clean = title.trim();
    if (!clean) return;
    const goal: GoalItem = {
      id: `g-${Date.now()}`,
      title: clean.slice(0, 200),
      category: (category.trim() || 'Personal').slice(0, 60),
      targetDate: targetDate || getTodayISO(),
      milestones: [],
    };
    commitData((prev) => ({ ...prev, goals: [goal, ...prev.goals] }));
    enqueueCloudOp((uid) => fsCreateGoal(uid, goal));
  };

  const deleteGoal = (goalId: string) => {
    commitData((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== goalId) }));
    enqueueCloudOp((uid) => fsDeleteGoal(uid, goalId));
  };

  const toggleGoalMilestone = (goalId: string, milestoneId: string) => {
    const goal = dataRef.current.goals.find((g) => g.id === goalId);
    if (!goal) return;
    const nextMilestones = goal.milestones.map((m) =>
      m.id === milestoneId ? { ...m, done: !m.done } : m
    );
    commitData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === goalId ? { ...g, milestones: nextMilestones } : g)),
    }));
    enqueueCloudOp((uid) => fsUpdateGoalMilestones(uid, goalId, nextMilestones));
  };

  const addGoalMilestone = (goalId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    const goal = dataRef.current.goals.find((g) => g.id === goalId);
    if (!goal) return;
    const nextMilestones = [
      ...goal.milestones,
      { id: `gm-${Date.now()}`, title: clean.slice(0, 200), done: false },
    ].slice(0, 50);
    commitData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === goalId ? { ...g, milestones: nextMilestones } : g)),
    }));
    enqueueCloudOp((uid) => fsUpdateGoalMilestones(uid, goalId, nextMilestones));
  };

  const deleteGoalMilestone = (goalId: string, milestoneId: string) => {
    const goal = dataRef.current.goals.find((g) => g.id === goalId);
    if (!goal) return;
    const nextMilestones = goal.milestones.filter((m) => m.id !== milestoneId);
    commitData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === goalId ? { ...g, milestones: nextMilestones } : g)),
    }));
    enqueueCloudOp((uid) => fsUpdateGoalMilestones(uid, goalId, nextMilestones));
  };

  // Import / Export / Reset
  const exportConfigJSON = (): string => JSON.stringify(dataRef.current, null, 2);

  const importConfigJSON = (rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<LifeOSData>;
      if (!parsed || typeof parsed !== 'object' || !parsed.theme) return false;
      const merged = mergeWithDefaults(parsed);
      commitData(() => merged);
      enqueueCloudOp((uid) => replaceCloudWorkspace(uid, merged));
      return true;
    } catch {
      return false;
    }
  };

  const resetAllData = () => {
    flushPendingCloudWrites();
    const fresh = createInitialData();
    commitData(() => fresh);
    enqueueCloudOp((uid) => replaceCloudWorkspace(uid, fresh));
  };

  return {
    data,
    user,
    authReady,
    isSigningIn,
    showLoginTransition,
    dismissLoginTransition,
    syncStatus,
    authError,
    syncError,
    signInWithGoogle,
    signOutUser,
    retrySync,
    clearAuthError,
    applyThemePreset,
    updateTheme,
    toggleDarkMode,
    toggleWidgetVisibility,
    hideWidget,
    toggleWidgetSpan,
    moveWidget,
    reorderWidgetsById,
    addTask,
    toggleTask,
    updateTaskPriority,
    deleteTask,
    toggleHabitDate,
    addHabit,
    deleteHabit,
    addScheduleBlock,
    toggleScheduleBlock,
    deleteScheduleBlock,
    setActiveNoteId,
    createNote,
    updateNote,
    deleteNote,
    addTransaction,
    deleteTransaction,
    setMonthlyBudgetLimit,
    updateReadingProgress,
    addReadingItem,
    deleteReadingItem,
    logTodayMood,
    updateCountdown,
    incrementFocusSession,
    addGoal,
    deleteGoal,
    toggleGoalMilestone,
    addGoalMilestone,
    deleteGoalMilestone,
    exportConfigJSON,
    importConfigJSON,
    resetAllData,
  };
}
