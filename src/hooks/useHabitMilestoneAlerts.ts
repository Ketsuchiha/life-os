import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { HabitItem } from '../types/lifeos';
import { computeHabitStreakStats } from '../utils/dates';
import {
  AVAILABLE_MILESTONES,
  buildHabitMilestoneAlert,
  formatMilestoneSummaryBody,
  loadAcknowledgedKeys,
  loadMilestoneAlertLog,
  loadMilestonePrefs,
  saveAcknowledgedKeys,
  saveMilestoneAlertLog,
  saveMilestonePrefs,
  type HabitMilestoneAlert,
} from '../utils/habitMilestones';

export interface HabitMilestoneAlertsController {
  enabledMilestones: number[];
  activeAlerts: HabitMilestoneAlert[];
  recentHistory: HabitMilestoneAlert[];
  toastAlert: HabitMilestoneAlert | null;
  notificationsSupported: boolean;
  browserAlertsEnabled: boolean;
  notificationDenied: boolean;
  toggleMilestoneThreshold: (days: number) => void;
  toggleBrowserAlerts: () => Promise<void>;
  dismissAlert: (alertId: string) => void;
  dismissAllActive: () => void;
  dismissToast: () => void;
  clearHistory: () => void;
}

export function useHabitMilestoneAlerts(habits: HabitItem[]): HabitMilestoneAlertsController {
  const notificationsSupported = typeof window !== 'undefined' && 'Notification' in window;

  const [enabledMilestones, setEnabledMilestones] = useState<number[]>(
    () => loadMilestonePrefs().enabledMilestones
  );
  const [browserAlertsEnabled, setBrowserAlertsEnabled] = useState<boolean>(() => {
    if (!notificationsSupported) return false;
    return loadMilestonePrefs().browserAlertsEnabled && Notification.permission === 'granted';
  });
  const [notificationDenied, setNotificationDenied] = useState<boolean>(
    () => notificationsSupported && Notification.permission === 'denied'
  );

  const [alerts, setAlerts] = useState<HabitMilestoneAlert[]>(() => loadMilestoneAlertLog());
  const [toastAlert, setToastAlert] = useState<HabitMilestoneAlert | null>(null);

  const acknowledgedRef = useRef<Set<string>>(loadAcknowledgedKeys());
  const prevStreaksRef = useRef<Map<string, number> | null>(null);
  const browserNotifiedIdsRef = useRef<Set<string>>(new Set());

  // Persist alert log
  useEffect(() => {
    saveMilestoneAlertLog(alerts);
  }, [alerts]);

  // Persist preferences
  useEffect(() => {
    saveMilestonePrefs({
      enabledMilestones,
      browserAlertsEnabled,
    });
  }, [enabledMilestones, browserAlertsEnabled]);

  const dispatchBrowserNotification = useCallback(
    (incoming: HabitMilestoneAlert[]) => {
      if (!browserAlertsEnabled || !notificationsSupported || Notification.permission !== 'granted') {
        return;
      }
      const fresh = incoming.filter((a) => !browserNotifiedIdsRef.current.has(a.id));
      if (fresh.length === 0) return;

      for (const item of fresh) {
        browserNotifiedIdsRef.current.add(item.id);
      }

      try {
        if (fresh.length === 1) {
          const single = fresh[0];
          new Notification(`${single.milestoneDays}-day habit milestone reached`, {
            body: formatMilestoneSummaryBody(single),
            tag: `lifeos-habit-milestone-${single.key}`,
          });
        } else {
          new Notification(`${fresh.length} habit streak milestones reached`, {
            body: fresh
              .slice(0, 3)
              .map((a) => `${a.habitName} (${a.milestoneDays}d)`)
              .join(' · '),
            tag: 'lifeos-habit-milestone-summary',
          });
        }
      } catch {
        // Ignore browser Notification constructor errors in restricted frames
      }
    },
    [browserAlertsEnabled, notificationsSupported]
  );

  // Automated milestone detector: runs whenever habit completion logs or enabled thresholds change
  useEffect(() => {
    const sortedMilestones = [...enabledMilestones].sort((a, b) => a - b);
    const prevMap = prevStreaksRef.current;
    const nextMap = new Map<string, number>();
    const newlyTriggered: HabitMilestoneAlert[] = [];
    const liveCrossings: HabitMilestoneAlert[] = [];

    for (const habit of habits) {
      const stats = computeHabitStreakStats(habit.completedDates);
      const currentStreak = stats.currentStreak;
      nextMap.set(habit.id, currentStreak);

      if (prevMap === null) {
        // Initial evaluation: surface any currently active unacknowledged milestone hit (e.g. 7 or 30 days)
        const activeMilestone = [...sortedMilestones].reverse().find((m) => currentStreak === m);
        if (activeMilestone !== undefined) {
          const key = `${habit.id}:${activeMilestone}`;
          const alreadyInActiveLog = alerts.some((a) => a.key === key && !a.dismissed);
          if (!acknowledgedRef.current.has(key) && !alreadyInActiveLog) {
            const alert = buildHabitMilestoneAlert(habit, activeMilestone, sortedMilestones, habits);
            newlyTriggered.push(alert);
            acknowledgedRef.current.add(key);
          }
        }
      } else {
        const previousStreak = prevMap.get(habit.id) ?? 0;
        if (currentStreak > previousStreak) {
          // Live upward crossing: check highest enabled milestone crossed in this update
          const crossed = [...sortedMilestones]
            .reverse()
            .find((m) => previousStreak < m && currentStreak >= m);
          if (crossed !== undefined) {
            const alert = buildHabitMilestoneAlert(habit, crossed, sortedMilestones, habits);
            newlyTriggered.push(alert);
            liveCrossings.push(alert);
            acknowledgedRef.current.add(alert.key);
          }
        }
      }
    }

    prevStreaksRef.current = nextMap;

    if (newlyTriggered.length > 0) {
      saveAcknowledgedKeys(acknowledgedRef.current);
      setAlerts((prev) => {
        const incomingKeys = new Set(newlyTriggered.map((a) => a.key));
        const kept = prev.filter((a) => !incomingKeys.has(a.key) || a.dismissed);
        return [...newlyTriggered, ...kept].slice(0, 20);
      });

      // Pop the floating summary toast on live crossings
      if (liveCrossings.length > 0) {
        setToastAlert(liveCrossings[0]);
      }
      dispatchBrowserNotification(newlyTriggered);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [habits, enabledMilestones, dispatchBrowserNotification]);

  // Prune active alerts for habits that were deleted or whose streak dropped below the milestone
  const activeAlerts = useMemo(() => {
    const habitById = new Map(habits.map((h) => [h.id, h]));
    return alerts.filter((alert) => {
      if (alert.dismissed) return false;
      const habit = habitById.get(alert.habitId);
      if (!habit) return false;
      const stats = computeHabitStreakStats(habit.completedDates);
      return stats.currentStreak >= alert.milestoneDays;
    });
  }, [alerts, habits]);

  const recentHistory = useMemo(() => alerts.slice(0, 8), [alerts]);

  const toggleMilestoneThreshold = useCallback((days: number) => {
    if (!AVAILABLE_MILESTONES.includes(days as (typeof AVAILABLE_MILESTONES)[number])) return;
    setEnabledMilestones((prev) => {
      const exists = prev.includes(days);
      if (exists && prev.length === 1) {
        // Keep at least one milestone active
        return prev;
      }
      const next = exists ? prev.filter((d) => d !== days) : [...prev, days].sort((a, b) => a - b);
      // Allow newly enabled milestone to trigger immediately if a habit currently sits on it
      if (!exists) {
        prevStreaksRef.current = null;
      }
      return next;
    });
  }, []);

  const toggleBrowserAlerts = useCallback(async () => {
    if (!notificationsSupported) return;
    if (browserAlertsEnabled) {
      setBrowserAlertsEnabled(false);
      return;
    }

    if (Notification.permission === 'granted') {
      setBrowserAlertsEnabled(true);
      setNotificationDenied(false);
      return;
    }

    if (Notification.permission === 'denied') {
      setNotificationDenied(true);
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setBrowserAlertsEnabled(true);
        setNotificationDenied(false);
      } else if (permission === 'denied') {
        setNotificationDenied(true);
      }
    } catch {
      // Ignore permission dialog errors
    }
  }, [browserAlertsEnabled, notificationsSupported]);

  const dismissAlert = useCallback((alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => {
        if (a.id !== alertId) return a;
        acknowledgedRef.current.add(a.key);
        return { ...a, dismissed: true };
      })
    );
    saveAcknowledgedKeys(acknowledgedRef.current);
    setToastAlert((curr) => (curr?.id === alertId ? null : curr));
  }, []);

  const dismissAllActive = useCallback(() => {
    setAlerts((prev) =>
      prev.map((a) => {
        if (!a.dismissed) {
          acknowledgedRef.current.add(a.key);
        }
        return { ...a, dismissed: true };
      })
    );
    saveAcknowledgedKeys(acknowledgedRef.current);
    setToastAlert(null);
  }, []);

  const dismissToast = useCallback(() => {
    setToastAlert(null);
  }, []);

  const clearHistory = useCallback(() => {
    setAlerts([]);
    setToastAlert(null);
  }, []);

  return {
    enabledMilestones,
    activeAlerts,
    recentHistory,
    toastAlert,
    notificationsSupported,
    browserAlertsEnabled,
    notificationDenied,
    toggleMilestoneThreshold,
    toggleBrowserAlerts,
    dismissAlert,
    dismissAllActive,
    dismissToast,
    clearHistory,
  };
}
