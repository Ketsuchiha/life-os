import type { HabitItem } from '../types/lifeos';
import { computeHabitStreakStats, computeHabitWeeklyConsistency, getTodayISO } from './dates';

export const AVAILABLE_MILESTONES = [3, 7, 14, 21, 30, 60, 100] as const;
export const DEFAULT_ENABLED_MILESTONES: number[] = [7, 14, 30, 60, 100];

export interface HabitMilestoneAlert {
  id: string;
  key: string; // `${habitId}:${milestoneDays}`
  habitId: string;
  habitName: string;
  cadence: string;
  milestoneDays: number;
  currentStreak: number;
  longestStreak: number;
  consistencyRate30d: number;
  totalLoggedDays: number;
  nextMilestone: number | null;
  daysToNext: number | null;
  triggeredAt: string; // ISO timestamp
  dateIso: string; // YYYY-MM-DD
  dismissed: boolean;
}

export interface HabitMilestonePreferences {
  enabledMilestones: number[];
  browserAlertsEnabled: boolean;
}

const PREFS_STORAGE_KEY = 'lifeos_habit_milestone_prefs_v1';
const ALERTS_STORAGE_KEY = 'lifeos_habit_milestone_alerts_v1';
const ACK_STORAGE_KEY = 'lifeos_habit_milestone_ack_v1';

export function loadMilestonePrefs(): HabitMilestonePreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return {
        enabledMilestones: [...DEFAULT_ENABLED_MILESTONES],
        browserAlertsEnabled: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<HabitMilestonePreferences>;
    const validSet = new Set<number>(AVAILABLE_MILESTONES);
    const enabled = Array.isArray(parsed.enabledMilestones)
      ? parsed.enabledMilestones
          .filter((n): n is number => typeof n === 'number' && validSet.has(n))
          .sort((a, b) => a - b)
      : [...DEFAULT_ENABLED_MILESTONES];

    return {
      enabledMilestones: enabled.length > 0 ? enabled : [...DEFAULT_ENABLED_MILESTONES],
      browserAlertsEnabled: Boolean(parsed.browserAlertsEnabled),
    };
  } catch {
    return {
      enabledMilestones: [...DEFAULT_ENABLED_MILESTONES],
      browserAlertsEnabled: false,
    };
  }
}

export function saveMilestonePrefs(prefs: HabitMilestonePreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadMilestoneAlertLog(): HabitMilestoneAlert[] {
  try {
    const raw = localStorage.getItem(ALERTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 20) as HabitMilestoneAlert[];
  } catch {
    return [];
  }
}

export function saveMilestoneAlertLog(alerts: HabitMilestoneAlert[]): void {
  try {
    localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alerts.slice(0, 20)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAcknowledgedKeys(): Set<string> {
  try {
    const raw = localStorage.getItem(ACK_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

export function saveAcknowledgedKeys(keys: Set<string>): void {
  try {
    localStorage.setItem(ACK_STORAGE_KEY, JSON.stringify(Array.from(keys).slice(-120)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getNextMilestoneTarget(
  currentStreak: number,
  enabledMilestones: number[]
): { nextMilestone: number | null; daysToNext: number | null } {
  const sorted = [...enabledMilestones].sort((a, b) => a - b);
  const next = sorted.find((m) => m > currentStreak) ?? null;
  return {
    nextMilestone: next,
    daysToNext: next !== null ? next - currentStreak : null,
  };
}

export function buildHabitMilestoneAlert(
  habit: HabitItem,
  milestoneDays: number,
  enabledMilestones: number[],
  allHabits: HabitItem[]
): HabitMilestoneAlert {
  const stats = computeHabitStreakStats(habit.completedDates);
  const consistency = computeHabitWeeklyConsistency(allHabits, habit.id, 4);
  const { nextMilestone, daysToNext } = getNextMilestoneTarget(stats.currentStreak, enabledMilestones);
  const uniqueLogged = new Set(habit.completedDates).size;
  const todayIso = getTodayISO();

  return {
    id: `hm-${habit.id}-${milestoneDays}-${Date.now()}`,
    key: `${habit.id}:${milestoneDays}`,
    habitId: habit.id,
    habitName: habit.name,
    cadence: habit.cadence,
    milestoneDays,
    currentStreak: stats.currentStreak,
    longestStreak: stats.longestStreak,
    consistencyRate30d: consistency.averageRate,
    totalLoggedDays: uniqueLogged,
    nextMilestone,
    daysToNext,
    triggeredAt: new Date().toISOString(),
    dateIso: todayIso,
    dismissed: false,
  };
}

export function formatMilestoneSummaryBody(alert: HabitMilestoneAlert): string {
  const parts = [
    `${alert.habitName} reached a ${alert.milestoneDays}-day consecutive streak`,
    `${alert.consistencyRate30d}% 4-week consistency`,
    `${alert.totalLoggedDays} total days logged`,
  ];
  if (alert.nextMilestone && alert.daysToNext !== null) {
    parts.push(`${alert.daysToNext}d to ${alert.nextMilestone}-day milestone`);
  }
  return parts.join(' · ');
}
