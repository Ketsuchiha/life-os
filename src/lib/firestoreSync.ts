import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { createInitialData } from '../data/initialData';
import type {
  BudgetTransaction,
  CountdownTarget,
  GoalItem,
  HabitItem,
  LifeOSData,
  MoodEntry,
  MoodLabel,
  NoteDocument,
  ReadingItem,
  ScheduleBlock,
  TaskItem,
  TaskPriority,
  ThemeSettings,
  WidgetInstance,
  WidgetSpan,
  WidgetType,
} from '../types/lifeos';
import { getTodayISO } from '../utils/dates';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';

const VALID_PRESETS = new Set(['editorial', 'cozy', 'scifi', 'vintage', 'obsidian']);
const VALID_FONT_SCALES = new Set(['compact', 'default', 'comfortable']);
const VALID_SURFACE_STYLES = new Set(['bordered', 'elevated', 'flat']);
const VALID_DENSITIES = new Set(['compact', 'balanced', 'airy']);
const VALID_TEXTURES = new Set(['none', 'dots', 'grid', 'paper']);
const VALID_COVERS = new Set(['minimal', 'cozy', 'scifi', 'vintage', 'gradient', 'none']);
const VALID_WIDGET_TYPES = new Set<WidgetType>([
  'tasks',
  'habits',
  'focus',
  'notes',
  'schedule',
  'budget',
  'reading',
  'mood',
  'clock',
  'quote',
  'goals',
  'weather',
]);
const VALID_PRIORITIES = new Set<TaskPriority>(['High', 'Medium', 'Low']);
const VALID_MOODS = new Set<MoodLabel>(['Calm', 'Energized', 'Focused', 'Reflective', 'Tired']);
const VALID_READING_KINDS = new Set<ReadingItem['kind']>(['Book', 'Course', 'Essay']);

export function sanitizeDocId(raw: string, fallbackPrefix: string): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 128);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val : fallback;
  return str.slice(0, maxLen);
}

function clampNonEmpty(val: unknown, maxLen: number, fallback: string): string {
  const str = typeof val === 'string' ? val.trim() : '';
  return str.length > 0 ? str.slice(0, maxLen) : fallback.slice(0, maxLen);
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.min(max, Math.max(min, num));
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  return Math.round(clampNumber(val, min, max, fallback));
}

export function sanitizeThemeForFirestore(theme: ThemeSettings): ThemeSettings {
  const def = createInitialData().theme;
  return {
    presetId: VALID_PRESETS.has(theme.presetId) ? theme.presetId : def.presetId,
    isDark: Boolean(theme.isDark),
    bg: clampNonEmpty(theme.bg, 32, def.bg),
    surface: clampNonEmpty(theme.surface, 32, def.surface),
    surfaceMuted: clampNonEmpty(theme.surfaceMuted, 32, def.surfaceMuted),
    sidebar: clampNonEmpty(theme.sidebar, 32, def.sidebar),
    border: clampNonEmpty(theme.border, 32, def.border),
    text: clampNonEmpty(theme.text, 32, def.text),
    textMuted: clampNonEmpty(theme.textMuted, 32, def.textMuted),
    accent: clampNonEmpty(theme.accent, 32, def.accent),
    displayFont: clampNonEmpty(theme.displayFont, 120, def.displayFont),
    bodyFont: clampNonEmpty(theme.bodyFont, 120, def.bodyFont),
    monoFont: clampNonEmpty(theme.monoFont, 120, def.monoFont),
    fontScale: VALID_FONT_SCALES.has(theme.fontScale) ? theme.fontScale : def.fontScale,
    radius: clampNumber(theme.radius, 0, 32, def.radius),
    surfaceStyle: VALID_SURFACE_STYLES.has(theme.surfaceStyle) ? theme.surfaceStyle : def.surfaceStyle,
    density: VALID_DENSITIES.has(theme.density) ? theme.density : def.density,
    canvasTexture: VALID_TEXTURES.has(theme.canvasTexture) ? theme.canvasTexture : def.canvasTexture,
    coverId: VALID_COVERS.has(theme.coverId) ? theme.coverId : def.coverId,
    showCover: Boolean(theme.showCover),
    animationsEnabled: Boolean(theme.animationsEnabled),
    workspaceName: clampString(theme.workspaceName, 80, def.workspaceName),
    userName: clampString(theme.userName, 80, def.userName),
  };
}

export function sanitizeCountdownForFirestore(countdown: CountdownTarget): CountdownTarget {
  return {
    title: clampString(countdown.title, 160, ''),
    targetDate: clampString(countdown.targetDate, 32, ''),
    location: clampString(countdown.location, 120, ''),
  };
}

function toTaskDoc(uid: string, task: TaskItem) {
  return {
    ownerId: uid,
    title: clampNonEmpty(task.title, 300, 'Untitled task'),
    category: clampNonEmpty(task.category, 60, 'Personal'),
    priority: VALID_PRIORITIES.has(task.priority) ? task.priority : ('Medium' as TaskPriority),
    dueDate: clampNonEmpty(task.dueDate, 32, getTodayISO()),
    completed: Boolean(task.completed),
    createdAtIso: clampNonEmpty(task.createdAt, 32, getTodayISO()),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function toNoteDoc(uid: string, note: NoteDocument) {
  return {
    ownerId: uid,
    title: clampString(note.title, 200, ''),
    folder: clampNonEmpty(note.folder, 80, 'Personal'),
    updatedAtIso: clampNonEmpty(note.updatedAt, 32, getTodayISO()),
    content: clampString(note.content, 20000, ''),
    checklist: Array.isArray(note.checklist)
      ? note.checklist.slice(0, 100).map((item, idx) => ({
          id: sanitizeDocId(item.id, `nc-${idx}`),
          text: clampString(item.text, 300, ''),
          done: Boolean(item.done),
        }))
      : [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function toWidgetDoc(uid: string, widget: WidgetInstance, order: number) {
  return {
    ownerId: uid,
    type: VALID_WIDGET_TYPES.has(widget.type) ? widget.type : ('tasks' as WidgetType),
    title: clampNonEmpty(widget.title, 120, 'Widget'),
    span: (widget.span === 2 ? 2 : 1) as WidgetSpan,
    visible: Boolean(widget.visible),
    order: clampInt(order, 0, 100, 0),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function toHabitDoc(uid: string, habit: HabitItem) {
  return {
    ownerId: uid,
    name: clampNonEmpty(habit.name, 160, 'Habit'),
    cadence: clampNonEmpty(habit.cadence, 80, 'Daily'),
    targetDaysPerWeek: clampInt(habit.targetDaysPerWeek, 1, 7, 7),
    completedDates: Array.isArray(habit.completedDates)
      ? habit.completedDates
          .filter((d): d is string => typeof d === 'string' && d.length > 0)
          .slice(-400)
          .map((d) => d.slice(0, 32))
      : [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function toGoalDoc(uid: string, goal: GoalItem) {
  return {
    ownerId: uid,
    title: clampNonEmpty(goal.title, 200, 'Goal'),
    category: clampNonEmpty(goal.category, 60, 'Personal'),
    targetDate: clampNonEmpty(goal.targetDate, 32, getTodayISO()),
    milestones: Array.isArray(goal.milestones)
      ? goal.milestones.slice(0, 50).map((m, idx) => ({
          id: sanitizeDocId(m.id, `gm-${idx}`),
          title: clampNonEmpty(m.title, 200, 'Milestone'),
          done: Boolean(m.done),
        }))
      : [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function toScheduleDoc(uid: string, block: ScheduleBlock) {
  return {
    ownerId: uid,
    startTime: clampNonEmpty(block.startTime, 16, '09:00'),
    endTime: clampNonEmpty(block.endTime, 16, '10:00'),
    title: clampNonEmpty(block.title, 200, 'Focus Block'),
    area: clampNonEmpty(block.area, 60, 'Focus'),
    completed: Boolean(block.completed),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function toTransactionDoc(uid: string, tx: BudgetTransaction) {
  return {
    ownerId: uid,
    label: clampNonEmpty(tx.label, 160, 'Item'),
    category: clampNonEmpty(tx.category, 60, 'General'),
    amount: clampNumber(tx.amount, 0.01, 100000000, 1),
    type: tx.type === 'income' ? 'income' : 'expense',
    date: clampNonEmpty(tx.date, 32, getTodayISO()),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function toReadingDoc(uid: string, item: ReadingItem) {
  const totalUnits = clampInt(item.totalUnits, 1, 100000, 100);
  const currentUnit = clampInt(item.currentUnit, 0, totalUnits, 0);
  return {
    ownerId: uid,
    title: clampNonEmpty(item.title, 200, 'Untitled'),
    author: clampNonEmpty(item.author, 120, 'Unknown'),
    kind: VALID_READING_KINDS.has(item.kind) ? item.kind : ('Book' as ReadingItem['kind']),
    currentUnit,
    totalUnits,
    unitLabel: clampNonEmpty(item.unitLabel, 32, 'pages'),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function toMoodDoc(uid: string, entry: MoodEntry) {
  return {
    ownerId: uid,
    date: clampNonEmpty(entry.date, 32, getTodayISO()),
    mood: VALID_MOODS.has(entry.mood) ? entry.mood : ('Calm' as MoodLabel),
    note: clampString(entry.note, 1000, ''),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function tsToMillis(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return 0;
}

const SUBCOLLECTIONS = [
  'tasks',
  'notes',
  'widgets',
  'habits',
  'goals',
  'schedule',
  'transactions',
  'readingList',
  'moodLogs',
] as const;

export async function ensureUserWorkspaceSeeded(uid: string, seedData: LifeOSData): Promise<boolean> {
  const userDocRef = doc(db, 'users', uid);
  try {
    const existingSnap = await getDoc(userDocRef);
    if (existingSnap.exists()) {
      return false;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  await writeFullWorkspaceBatched(uid, seedData, true);
  return true;
}

/**
 * Non-destructively merges locally created items (from a signed-out session)
 * into an existing cloud workspace without overwriting or deleting existing cloud records.
 */
export async function mergeLocalWorkspaceIntoCloud(
  uid: string,
  localData: LifeOSData
): Promise<number> {
  type PendingSet = {
    ref: ReturnType<typeof doc>;
    payload: Record<string, unknown>;
  };

  const writes: PendingSet[] = [];
  const existingIdsBySub = new Map<string, Set<string>>();

  for (const sub of SUBCOLLECTIONS) {
    if (sub === 'widgets') continue;
    const colPath = `users/${uid}/${sub}`;
    try {
      const snap = await getDocs(query(collection(db, 'users', uid, sub), where('ownerId', '==', uid)));
      existingIdsBySub.set(sub, new Set(snap.docs.map((d) => d.id)));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colPath);
    }
  }

  localData.tasks.forEach((task, idx) => {
    const id = sanitizeDocId(task.id, `t-${idx}`);
    if (!existingIdsBySub.get('tasks')?.has(id)) {
      writes.push({ ref: doc(db, 'users', uid, 'tasks', id), payload: toTaskDoc(uid, task) });
    }
  });

  localData.notes.forEach((note, idx) => {
    const id = sanitizeDocId(note.id, `n-${idx}`);
    if (!existingIdsBySub.get('notes')?.has(id)) {
      writes.push({ ref: doc(db, 'users', uid, 'notes', id), payload: toNoteDoc(uid, note) });
    }
  });

  localData.habits.forEach((habit, idx) => {
    const id = sanitizeDocId(habit.id, `h-${idx}`);
    if (!existingIdsBySub.get('habits')?.has(id)) {
      writes.push({ ref: doc(db, 'users', uid, 'habits', id), payload: toHabitDoc(uid, habit) });
    }
  });

  localData.goals.forEach((goal, idx) => {
    const id = sanitizeDocId(goal.id, `g-${idx}`);
    if (!existingIdsBySub.get('goals')?.has(id)) {
      writes.push({ ref: doc(db, 'users', uid, 'goals', id), payload: toGoalDoc(uid, goal) });
    }
  });

  localData.schedule.forEach((block, idx) => {
    const id = sanitizeDocId(block.id, `s-${idx}`);
    if (!existingIdsBySub.get('schedule')?.has(id)) {
      writes.push({ ref: doc(db, 'users', uid, 'schedule', id), payload: toScheduleDoc(uid, block) });
    }
  });

  localData.transactions.forEach((tx, idx) => {
    const id = sanitizeDocId(tx.id, `b-${idx}`);
    if (!existingIdsBySub.get('transactions')?.has(id)) {
      writes.push({ ref: doc(db, 'users', uid, 'transactions', id), payload: toTransactionDoc(uid, tx) });
    }
  });

  localData.readingList.forEach((item, idx) => {
    const id = sanitizeDocId(item.id, `r-${idx}`);
    if (!existingIdsBySub.get('readingList')?.has(id)) {
      writes.push({ ref: doc(db, 'users', uid, 'readingList', id), payload: toReadingDoc(uid, item) });
    }
  });

  localData.moodLogs.forEach((entry, idx) => {
    const id = sanitizeDocId(entry.date, `m-${idx}`);
    if (!existingIdsBySub.get('moodLogs')?.has(id)) {
      writes.push({ ref: doc(db, 'users', uid, 'moodLogs', id), payload: toMoodDoc(uid, entry) });
    }
  });

  for (let i = 0; i < writes.length; i += 400) {
    const batch = writeBatch(db);
    writes.slice(i, i + 400).forEach((w) => batch.set(w.ref, w.payload));
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }

  // Merge non-empty root workspace settings only when cloud still has empty/zero defaults
  const userDocRef = doc(db, 'users', uid);
  try {
    const rootSnap = await getDoc(userDocRef);
    if (rootSnap.exists()) {
      const rootData = rootSnap.data();
      const cloudLimit = typeof rootData.monthlyBudgetLimit === 'number' ? rootData.monthlyBudgetLimit : 0;
      if (cloudLimit === 0 && localData.monthlyBudgetLimit > 0) {
        await updateDoc(userDocRef, {
          monthlyBudgetLimit: clampNumber(localData.monthlyBudgetLimit, 0, 100000000, 0),
          updatedAt: serverTimestamp(),
        });
      }

      const cloudCountdown = rootData.countdown as CountdownTarget | undefined;
      if ((!cloudCountdown || !cloudCountdown.title) && localData.countdown.title.trim().length > 0) {
        await updateDoc(userDocRef, {
          countdown: sanitizeCountdownForFirestore(localData.countdown),
          updatedAt: serverTimestamp(),
        });
      }

      const cloudFocus = typeof rootData.focusSessionsCompleted === 'number' ? rootData.focusSessionsCompleted : 0;
      if (cloudFocus === 0 && localData.focusSessionsCompleted > 0) {
        await updateDoc(userDocRef, {
          focusSessionsCompleted: clampNumber(localData.focusSessionsCompleted, 0, 1000000, 0),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  return writes.length;
}

export async function replaceCloudWorkspace(uid: string, nextData: LifeOSData): Promise<void> {
  const userDocRef = doc(db, 'users', uid);
  let workspaceExists = false;
  try {
    const snap = await getDoc(userDocRef);
    workspaceExists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (workspaceExists) {
    // Delete existing subcollection docs in batches before recreating
    const refsToDelete: ReturnType<typeof doc>[] = [];
    for (const sub of SUBCOLLECTIONS) {
      const colPath = `users/${uid}/${sub}`;
      try {
        const snap = await getDocs(query(collection(db, 'users', uid, sub), where('ownerId', '==', uid)));
        snap.forEach((docSnap) => refsToDelete.push(docSnap.ref));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    }

    for (let i = 0; i < refsToDelete.length; i += 400) {
      const batch = writeBatch(db);
      refsToDelete.slice(i, i + 400).forEach((ref) => batch.delete(ref));
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
      }
    }
  }

  await writeFullWorkspaceBatched(uid, nextData, !workspaceExists);
}

async function writeFullWorkspaceBatched(uid: string, source: LifeOSData, isCreate: boolean): Promise<void> {
  type PendingWrite = {
    ref: ReturnType<typeof doc>;
    payload: Record<string, unknown>;
    mode: 'set' | 'update';
  };

  const writes: PendingWrite[] = [];
  const userDocRef = doc(db, 'users', uid);
  const workspaceSettings = {
    theme: sanitizeThemeForFirestore(source.theme),
    activeNoteId: clampString(source.activeNoteId, 128, source.notes[0]?.id ?? ''),
    monthlyBudgetLimit: clampNumber(source.monthlyBudgetLimit, 0, 100000000, 0),
    focusSessionsCompleted: clampNumber(source.focusSessionsCompleted, 0, 1000000, 0),
    countdown: sanitizeCountdownForFirestore(source.countdown),
  };

  if (isCreate) {
    writes.push({
      ref: userDocRef,
      mode: 'set',
      payload: {
        ownerId: uid,
        ...workspaceSettings,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  } else {
    writes.push({
      ref: userDocRef,
      mode: 'update',
      payload: {
        ...workspaceSettings,
        updatedAt: serverTimestamp(),
      },
    });
  }

  source.tasks.forEach((task, idx) => {
    const id = sanitizeDocId(task.id, `t-${idx}`);
    writes.push({ ref: doc(db, 'users', uid, 'tasks', id), mode: 'set', payload: toTaskDoc(uid, task) });
  });

  source.notes.forEach((note, idx) => {
    const id = sanitizeDocId(note.id, `n-${idx}`);
    writes.push({ ref: doc(db, 'users', uid, 'notes', id), mode: 'set', payload: toNoteDoc(uid, note) });
  });

  source.widgets.slice(0, 100).forEach((widget, idx) => {
    const id = sanitizeDocId(widget.id, `w-${idx}`);
    writes.push({
      ref: doc(db, 'users', uid, 'widgets', id),
      mode: 'set',
      payload: toWidgetDoc(uid, widget, idx),
    });
  });

  source.habits.forEach((habit, idx) => {
    const id = sanitizeDocId(habit.id, `h-${idx}`);
    writes.push({ ref: doc(db, 'users', uid, 'habits', id), mode: 'set', payload: toHabitDoc(uid, habit) });
  });

  source.goals.forEach((goal, idx) => {
    const id = sanitizeDocId(goal.id, `g-${idx}`);
    writes.push({ ref: doc(db, 'users', uid, 'goals', id), mode: 'set', payload: toGoalDoc(uid, goal) });
  });

  source.schedule.forEach((block, idx) => {
    const id = sanitizeDocId(block.id, `s-${idx}`);
    writes.push({ ref: doc(db, 'users', uid, 'schedule', id), mode: 'set', payload: toScheduleDoc(uid, block) });
  });

  source.transactions.forEach((tx, idx) => {
    const id = sanitizeDocId(tx.id, `b-${idx}`);
    writes.push({ ref: doc(db, 'users', uid, 'transactions', id), mode: 'set', payload: toTransactionDoc(uid, tx) });
  });

  source.readingList.forEach((item, idx) => {
    const id = sanitizeDocId(item.id, `r-${idx}`);
    writes.push({ ref: doc(db, 'users', uid, 'readingList', id), mode: 'set', payload: toReadingDoc(uid, item) });
  });

  source.moodLogs.forEach((entry, idx) => {
    const id = sanitizeDocId(entry.date, `m-${idx}`);
    writes.push({ ref: doc(db, 'users', uid, 'moodLogs', id), mode: 'set', payload: toMoodDoc(uid, entry) });
  });

  for (let i = 0; i < writes.length; i += 400) {
    const batch = writeBatch(db);
    writes.slice(i, i + 400).forEach((w) => {
      if (w.mode === 'set') {
        batch.set(w.ref, w.payload);
      } else {
        batch.update(w.ref, w.payload);
      }
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }
}

export interface WorkspaceListenerCallbacks {
  onWorkspaceDoc: (patch: {
    theme?: ThemeSettings;
    activeNoteId?: string;
    monthlyBudgetLimit?: number;
    focusSessionsCompleted?: number;
    countdown?: CountdownTarget;
  }) => void;
  onTasks: (tasks: TaskItem[]) => void;
  onNotes: (notes: NoteDocument[]) => void;
  onWidgets: (widgets: WidgetInstance[]) => void;
  onHabits: (habits: HabitItem[]) => void;
  onGoals: (goals: GoalItem[]) => void;
  onSchedule: (schedule: ScheduleBlock[]) => void;
  onTransactions: (transactions: BudgetTransaction[]) => void;
  onReadingList: (readingList: ReadingItem[]) => void;
  onMoodLogs: (moodLogs: MoodEntry[]) => void;
  onError: (err: unknown) => void;
}

export function subscribeToUserWorkspace(
  uid: string,
  callbacks: WorkspaceListenerCallbacks
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  const handleListenerError = (op: OperationType, path: string) => (error: unknown) => {
    try {
      handleFirestoreError(error, op, path);
    } catch (wrapped) {
      callbacks.onError(wrapped);
    }
  };

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        callbacks.onWorkspaceDoc({
          theme: d.theme as ThemeSettings | undefined,
          activeNoteId: typeof d.activeNoteId === 'string' ? d.activeNoteId : undefined,
          monthlyBudgetLimit: typeof d.monthlyBudgetLimit === 'number' ? d.monthlyBudgetLimit : undefined,
          focusSessionsCompleted:
            typeof d.focusSessionsCompleted === 'number' ? d.focusSessionsCompleted : undefined,
          countdown: d.countdown as CountdownTarget | undefined,
        });
      },
      handleListenerError(OperationType.GET, `users/${uid}`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'tasks'), where('ownerId', '==', uid)),
      (snap) => {
        const rows = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            ts: tsToMillis(d.createdAt),
            item: {
              id: docSnap.id,
              title: String(d.title ?? ''),
              category: String(d.category ?? 'Personal'),
              priority: (VALID_PRIORITIES.has(d.priority) ? d.priority : 'Medium') as TaskPriority,
              dueDate: String(d.dueDate ?? getTodayISO()),
              completed: Boolean(d.completed),
              createdAt: String(d.createdAtIso ?? getTodayISO()),
            } satisfies TaskItem,
          };
        });
        rows.sort((a, b) => b.ts - a.ts || b.item.id.localeCompare(a.item.id));
        callbacks.onTasks(rows.map((r) => r.item));
      },
      handleListenerError(OperationType.LIST, `users/${uid}/tasks`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'notes'), where('ownerId', '==', uid)),
      (snap) => {
        const rows = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            ts: tsToMillis(d.updatedAt) || tsToMillis(d.createdAt),
            item: {
              id: docSnap.id,
              title: String(d.title ?? ''),
              folder: String(d.folder ?? 'Personal'),
              updatedAt: String(d.updatedAtIso ?? getTodayISO()),
              content: String(d.content ?? ''),
              checklist: Array.isArray(d.checklist)
                ? d.checklist.map((c: Record<string, unknown>, idx: number) => ({
                    id: String(c.id ?? `nc-${idx}`),
                    text: String(c.text ?? ''),
                    done: Boolean(c.done),
                  }))
                : [],
            } satisfies NoteDocument,
          };
        });
        rows.sort((a, b) => b.ts - a.ts || b.item.id.localeCompare(a.item.id));
        callbacks.onNotes(rows.map((r) => r.item));
      },
      handleListenerError(OperationType.LIST, `users/${uid}/notes`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'widgets'), where('ownerId', '==', uid)),
      (snap) => {
        const rows = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            order: typeof d.order === 'number' ? d.order : 99,
            item: {
              id: docSnap.id,
              type: (VALID_WIDGET_TYPES.has(d.type) ? d.type : 'tasks') as WidgetType,
              title: String(d.title ?? 'Widget'),
              span: (d.span === 2 ? 2 : 1) as WidgetSpan,
              visible: Boolean(d.visible),
            } satisfies WidgetInstance,
          };
        });
        rows.sort((a, b) => a.order - b.order || a.item.id.localeCompare(b.item.id));
        callbacks.onWidgets(rows.map((r) => r.item));
      },
      handleListenerError(OperationType.LIST, `users/${uid}/widgets`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'habits'), where('ownerId', '==', uid)),
      (snap) => {
        const rows = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            ts: tsToMillis(d.createdAt),
            item: {
              id: docSnap.id,
              name: String(d.name ?? ''),
              cadence: String(d.cadence ?? 'Daily'),
              targetDaysPerWeek: typeof d.targetDaysPerWeek === 'number' ? d.targetDaysPerWeek : 7,
              completedDates: Array.isArray(d.completedDates)
                ? d.completedDates.filter((x): x is string => typeof x === 'string')
                : [],
            } satisfies HabitItem,
          };
        });
        rows.sort((a, b) => a.ts - b.ts || a.item.id.localeCompare(b.item.id));
        callbacks.onHabits(rows.map((r) => r.item));
      },
      handleListenerError(OperationType.LIST, `users/${uid}/habits`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'goals'), where('ownerId', '==', uid)),
      (snap) => {
        const rows = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            ts: tsToMillis(d.createdAt),
            item: {
              id: docSnap.id,
              title: String(d.title ?? ''),
              category: String(d.category ?? 'Personal'),
              targetDate: String(d.targetDate ?? getTodayISO()),
              milestones: Array.isArray(d.milestones)
                ? d.milestones.map((m: Record<string, unknown>, idx: number) => ({
                    id: String(m.id ?? `gm-${idx}`),
                    title: String(m.title ?? ''),
                    done: Boolean(m.done),
                  }))
                : [],
            } satisfies GoalItem,
          };
        });
        rows.sort((a, b) => b.ts - a.ts || b.item.id.localeCompare(a.item.id));
        callbacks.onGoals(rows.map((r) => r.item));
      },
      handleListenerError(OperationType.LIST, `users/${uid}/goals`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'schedule'), where('ownerId', '==', uid)),
      (snap) => {
        const list: ScheduleBlock[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            startTime: String(d.startTime ?? '09:00'),
            endTime: String(d.endTime ?? '10:00'),
            title: String(d.title ?? ''),
            area: String(d.area ?? 'Focus'),
            completed: Boolean(d.completed),
          };
        });
        list.sort((a, b) => a.startTime.localeCompare(b.startTime));
        callbacks.onSchedule(list);
      },
      handleListenerError(OperationType.LIST, `users/${uid}/schedule`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'transactions'), where('ownerId', '==', uid)),
      (snap) => {
        const rows = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            ts: tsToMillis(d.createdAt),
            item: {
              id: docSnap.id,
              label: String(d.label ?? ''),
              category: String(d.category ?? 'General'),
              amount: typeof d.amount === 'number' ? d.amount : 0,
              type: d.type === 'income' ? 'income' : 'expense',
              date: String(d.date ?? getTodayISO()),
            } satisfies BudgetTransaction,
          };
        });
        rows.sort((a, b) => b.ts - a.ts || b.item.id.localeCompare(a.item.id));
        callbacks.onTransactions(rows.map((r) => r.item));
      },
      handleListenerError(OperationType.LIST, `users/${uid}/transactions`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'readingList'), where('ownerId', '==', uid)),
      (snap) => {
        const rows = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            ts: tsToMillis(d.createdAt),
            item: {
              id: docSnap.id,
              title: String(d.title ?? ''),
              author: String(d.author ?? 'Unknown'),
              kind: (VALID_READING_KINDS.has(d.kind) ? d.kind : 'Book') as ReadingItem['kind'],
              currentUnit: typeof d.currentUnit === 'number' ? d.currentUnit : 0,
              totalUnits: typeof d.totalUnits === 'number' ? d.totalUnits : 1,
              unitLabel: String(d.unitLabel ?? 'pages'),
            } satisfies ReadingItem,
          };
        });
        rows.sort((a, b) => b.ts - a.ts || b.item.id.localeCompare(a.item.id));
        callbacks.onReadingList(rows.map((r) => r.item));
      },
      handleListenerError(OperationType.LIST, `users/${uid}/readingList`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'moodLogs'), where('ownerId', '==', uid)),
      (snap) => {
        const list: MoodEntry[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            date: String(d.date ?? docSnap.id),
            mood: (VALID_MOODS.has(d.mood) ? d.mood : 'Calm') as MoodLabel,
            note: String(d.note ?? ''),
          };
        });
        list.sort((a, b) => a.date.localeCompare(b.date));
        callbacks.onMoodLogs(list.slice(-14));
      },
      handleListenerError(OperationType.LIST, `users/${uid}/moodLogs`)
    )
  );

  return () => {
    unsubs.forEach((unsub) => unsub());
  };
}

// ============================================================================
// Granular Firestore Mutation Helpers (each enforces strict rules & error logs)
// ============================================================================

export async function fsUpdateWorkspaceField(
  uid: string,
  patch: Record<string, unknown>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsCreateTask(uid: string, task: TaskItem): Promise<void> {
  const id = sanitizeDocId(task.id, 't');
  const path = `users/${uid}/tasks/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'tasks', id), toTaskDoc(uid, task));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateTask(
  uid: string,
  taskId: string,
  patch: Partial<Pick<TaskItem, 'completed' | 'priority' | 'title' | 'category' | 'dueDate'>>
): Promise<void> {
  const id = sanitizeDocId(taskId, 't');
  const path = `users/${uid}/tasks/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', id), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsDeleteTask(uid: string, taskId: string): Promise<void> {
  const id = sanitizeDocId(taskId, 't');
  const path = `users/${uid}/tasks/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fsCreateNote(uid: string, note: NoteDocument): Promise<void> {
  const id = sanitizeDocId(note.id, 'n');
  const path = `users/${uid}/notes/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'notes', id), toNoteDoc(uid, note));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateNote(
  uid: string,
  noteId: string,
  patch: Partial<Pick<NoteDocument, 'title' | 'folder' | 'content' | 'checklist'>>
): Promise<void> {
  const id = sanitizeDocId(noteId, 'n');
  const path = `users/${uid}/notes/${id}`;
  const payload: Record<string, unknown> = {
    updatedAtIso: getTodayISO(),
    updatedAt: serverTimestamp(),
  };
  if (patch.title !== undefined) payload.title = clampString(patch.title, 200, '');
  if (patch.folder !== undefined) payload.folder = clampNonEmpty(patch.folder, 80, 'Personal');
  if (patch.content !== undefined) payload.content = clampString(patch.content, 20000, '');
  if (patch.checklist !== undefined) {
    payload.checklist = patch.checklist.slice(0, 100).map((item, idx) => ({
      id: sanitizeDocId(item.id, `nc-${idx}`),
      text: clampString(item.text, 300, ''),
      done: Boolean(item.done),
    }));
  }
  try {
    await updateDoc(doc(db, 'users', uid, 'notes', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsDeleteNote(uid: string, noteId: string): Promise<void> {
  const id = sanitizeDocId(noteId, 'n');
  const path = `users/${uid}/notes/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fsCreateWidget(uid: string, widget: WidgetInstance, order: number): Promise<void> {
  const id = sanitizeDocId(widget.id, 'w');
  const path = `users/${uid}/widgets/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'widgets', id), toWidgetDoc(uid, widget, order));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateWidget(
  uid: string,
  widgetId: string,
  patch: Partial<{ visible: boolean; span: WidgetSpan; order: number; title: string }>
): Promise<void> {
  const id = sanitizeDocId(widgetId, 'w');
  const path = `users/${uid}/widgets/${id}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.visible !== undefined) payload.visible = Boolean(patch.visible);
  if (patch.span !== undefined) payload.span = patch.span === 2 ? 2 : 1;
  if (patch.order !== undefined) payload.order = clampInt(patch.order, 0, 100, 0);
  if (patch.title !== undefined) payload.title = clampNonEmpty(patch.title, 120, 'Widget');
  try {
    await updateDoc(doc(db, 'users', uid, 'widgets', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsReorderWidgets(uid: string, widgets: WidgetInstance[]): Promise<void> {
  const batch = writeBatch(db);
  widgets.slice(0, 100).forEach((widget, idx) => {
    const id = sanitizeDocId(widget.id, `w-${idx}`);
    batch.update(doc(db, 'users', uid, 'widgets', id), {
      order: clampInt(idx, 0, 100, 0),
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/widgets`);
  }
}

export async function fsCreateHabit(uid: string, habit: HabitItem): Promise<void> {
  const id = sanitizeDocId(habit.id, 'h');
  const path = `users/${uid}/habits/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'habits', id), toHabitDoc(uid, habit));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateHabitDates(uid: string, habitId: string, completedDates: string[]): Promise<void> {
  const id = sanitizeDocId(habitId, 'h');
  const path = `users/${uid}/habits/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'habits', id), {
      completedDates: completedDates.slice(-400).map((d) => d.slice(0, 32)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsDeleteHabit(uid: string, habitId: string): Promise<void> {
  const id = sanitizeDocId(habitId, 'h');
  const path = `users/${uid}/habits/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'habits', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fsCreateGoal(uid: string, goal: GoalItem): Promise<void> {
  const id = sanitizeDocId(goal.id, 'g');
  const path = `users/${uid}/goals/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'goals', id), toGoalDoc(uid, goal));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateGoalMilestones(
  uid: string,
  goalId: string,
  milestones: GoalItem['milestones']
): Promise<void> {
  const id = sanitizeDocId(goalId, 'g');
  const path = `users/${uid}/goals/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'goals', id), {
      milestones: milestones.slice(0, 50).map((m, idx) => ({
        id: sanitizeDocId(m.id, `gm-${idx}`),
        title: clampNonEmpty(m.title, 200, 'Milestone'),
        done: Boolean(m.done),
      })),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsDeleteGoal(uid: string, goalId: string): Promise<void> {
  const id = sanitizeDocId(goalId, 'g');
  const path = `users/${uid}/goals/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'goals', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fsCreateScheduleBlock(uid: string, block: ScheduleBlock): Promise<void> {
  const id = sanitizeDocId(block.id, 's');
  const path = `users/${uid}/schedule/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'schedule', id), toScheduleDoc(uid, block));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateScheduleBlock(uid: string, blockId: string, completed: boolean): Promise<void> {
  const id = sanitizeDocId(blockId, 's');
  const path = `users/${uid}/schedule/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'schedule', id), {
      completed: Boolean(completed),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsDeleteScheduleBlock(uid: string, blockId: string): Promise<void> {
  const id = sanitizeDocId(blockId, 's');
  const path = `users/${uid}/schedule/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'schedule', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fsCreateTransaction(uid: string, tx: BudgetTransaction): Promise<void> {
  const id = sanitizeDocId(tx.id, 'b');
  const path = `users/${uid}/transactions/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'transactions', id), toTransactionDoc(uid, tx));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsDeleteTransaction(uid: string, txId: string): Promise<void> {
  const id = sanitizeDocId(txId, 'b');
  const path = `users/${uid}/transactions/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'transactions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fsCreateReadingItem(uid: string, item: ReadingItem): Promise<void> {
  const id = sanitizeDocId(item.id, 'r');
  const path = `users/${uid}/readingList/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'readingList', id), toReadingDoc(uid, item));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateReadingProgress(
  uid: string,
  itemId: string,
  currentUnit: number
): Promise<void> {
  const id = sanitizeDocId(itemId, 'r');
  const path = `users/${uid}/readingList/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'readingList', id), {
      currentUnit: clampInt(currentUnit, 0, 100000, 0),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsDeleteReadingItem(uid: string, itemId: string): Promise<void> {
  const id = sanitizeDocId(itemId, 'r');
  const path = `users/${uid}/readingList/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'readingList', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fsUpsertMoodLog(uid: string, entry: MoodEntry): Promise<void> {
  const id = sanitizeDocId(entry.date, 'm');
  const ref = doc(db, 'users', uid, 'moodLogs', id);
  const path = `users/${uid}/moodLogs/${id}`;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        mood: VALID_MOODS.has(entry.mood) ? entry.mood : ('Calm' as MoodLabel),
        note: clampString(entry.note, 1000, ''),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, toMoodDoc(uid, entry));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
