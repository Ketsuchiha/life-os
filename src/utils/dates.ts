export function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  return formatISODate(new Date());
}

export function getOffsetDateISO(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return formatISODate(date);
}

export function getRecentDays(count: number): { iso: string; shortDay: string; dayNum: string; isToday: boolean }[] {
  const days: { iso: string; shortDay: string; dayNum: string; isToday: boolean }[] = [];
  const todayIso = getTodayISO();
  const weekdayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = formatISODate(d);
    days.push({
      iso,
      shortDay: weekdayFmt.format(d),
      dayNum: String(d.getDate()),
      isToday: iso === todayIso,
    });
  }
  return days;
}

export interface HabitStreakStats {
  currentStreak: number;
  longestStreak: number;
  completedToday: boolean;
  isAtRiskToday: boolean;
  isPersonalBest: boolean;
  milestoneLabel: string | null;
  milestoneShort: string | null;
}

function parseISODateLocal(iso: string): Date | null {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function getNextISODate(iso: string): string | null {
  const d = parseISODateLocal(iso);
  if (!d) return null;
  d.setDate(d.getDate() + 1);
  return formatISODate(d);
}

export function computeHabitStreakStats(completedDates: string[]): HabitStreakStats {
  const uniqueDates = Array.from(new Set(completedDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))).sort();
  const dateSet = new Set(uniqueDates);

  const todayDate = new Date();
  const todayIso = formatISODate(todayDate);
  const completedToday = dateSet.has(todayIso);

  // Current streak with grace period: includes yesterday if today is not logged yet
  let currentStreak = 0;
  const cursor = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  if (!completedToday) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dateSet.has(formatISODate(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // All-time longest consecutive run across full history (calendar-stepped for DST safety)
  let longestStreak = 0;
  let running = 0;
  let expectedNext: string | null = null;
  for (const iso of uniqueDates) {
    if (expectedNext !== null && iso === expectedNext) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) {
      longestStreak = running;
    }
    expectedNext = getNextISODate(iso);
  }

  if (currentStreak > longestStreak) {
    longestStreak = currentStreak;
  }

  const isAtRiskToday = currentStreak > 0 && !completedToday;
  const isPersonalBest = currentStreak > 0 && currentStreak === longestStreak;

  let milestoneLabel: string | null = null;
  let milestoneShort: string | null = null;
  if (currentStreak >= 30) {
    milestoneLabel = '30-day milestone';
    milestoneShort = '30d milestone';
  } else if (currentStreak >= 14) {
    milestoneLabel = '14-day milestone';
    milestoneShort = '14d milestone';
  } else if (currentStreak >= 7) {
    milestoneLabel = '7-day milestone';
    milestoneShort = '7d milestone';
  } else if (currentStreak >= 3) {
    milestoneLabel = '3-day milestone';
    milestoneShort = '3d milestone';
  }

  return {
    currentStreak,
    longestStreak,
    completedToday,
    isAtRiskToday,
    isPersonalBest,
    milestoneLabel,
    milestoneShort,
  };
}

export function calculateStreak(completedDates: string[]): number {
  return computeHabitStreakStats(completedDates).currentStreak;
}

export function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatReadableDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function daysUntil(isoDate: string): number {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return 0;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export type TaskUrgencyLevel = 'overdue' | 'due24h' | 'normal';

export interface TaskDueUrgency {
  level: TaskUrgencyLevel;
  isWithin24Hours: boolean;
  isOverdue: boolean;
  label: string;
  hoursRemaining: number | null;
}

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_24_HOURS = 24 * MS_PER_HOUR;

export function getTaskDueUrgency(dueDate: string, now: Date = new Date()): TaskDueUrgency {
  if (!dueDate) {
    return { level: 'normal', isWithin24Hours: false, isOverdue: false, label: '', hoursRemaining: null };
  }

  // Handle explicit ISO datetime strings (e.g. "2026-11-21T16:30")
  if (dueDate.includes('T')) {
    const parsed = new Date(dueDate);
    if (!Number.isNaN(parsed.getTime())) {
      const diffMs = parsed.getTime() - now.getTime();
      if (diffMs < 0) {
        return {
          level: 'overdue',
          isWithin24Hours: false,
          isOverdue: true,
          label: 'Overdue',
          hoursRemaining: 0,
        };
      }
      if (diffMs <= MS_24_HOURS) {
        const hours = Math.max(1, Math.ceil(diffMs / MS_PER_HOUR));
        return {
          level: 'due24h',
          isWithin24Hours: true,
          isOverdue: false,
          label: diffMs < MS_PER_HOUR ? 'Due within 1h' : `Due in ${hours}h`,
          hoursRemaining: hours,
        };
      }
      return {
        level: 'normal',
        isWithin24Hours: false,
        isOverdue: false,
        label: formatReadableDate(dueDate.slice(0, 10)),
        hoursRemaining: null,
      };
    }
  }

  // Handle YYYY-MM-DD local calendar dates
  const parts = dueDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return { level: 'normal', isWithin24Hours: false, isOverdue: false, label: dueDate, hoursRemaining: null };
  }

  const [y, m, d] = parts;
  const startOfDueDay = new Date(y, m - 1, d, 0, 0, 0, 0);
  const endOfDueDay = new Date(y, m - 1, d, 23, 59, 59, 999);
  const nowMs = now.getTime();
  const horizon24hMs = nowMs + MS_24_HOURS;

  if (endOfDueDay.getTime() < nowMs) {
    return {
      level: 'overdue',
      isWithin24Hours: false,
      isOverdue: true,
      label: `Overdue · ${formatReadableDate(dueDate)}`,
      hoursRemaining: 0,
    };
  }

  const todayIso = formatISODate(now);
  if (dueDate === todayIso) {
    const hoursLeftToday = Math.max(1, Math.ceil((endOfDueDay.getTime() - nowMs) / MS_PER_HOUR));
    return {
      level: 'due24h',
      isWithin24Hours: true,
      isOverdue: false,
      label: `Due today · ${hoursLeftToday}h left`,
      hoursRemaining: hoursLeftToday,
    };
  }

  if (startOfDueDay.getTime() <= horizon24hMs) {
    const hoursUntilTomorrow = Math.max(1, Math.ceil((startOfDueDay.getTime() - nowMs) / MS_PER_HOUR));
    return {
      level: 'due24h',
      isWithin24Hours: true,
      isOverdue: false,
      label: `Due tomorrow · in ${hoursUntilTomorrow}h`,
      hoursRemaining: hoursUntilTomorrow,
    };
  }

  return {
    level: 'normal',
    isWithin24Hours: false,
    isOverdue: false,
    label: formatReadableDate(dueDate),
    hoursRemaining: null,
  };
}

export interface HabitWeeklyPoint {
  id: string;
  label: string;
  rangeLabel: string;
  rate: number;
  completed: number;
  possible: number;
}

export interface HabitWeeklyConsistencySummary {
  points: HabitWeeklyPoint[];
  averageRate: number;
  weekDelta: number;
}

export function computeHabitWeeklyConsistency(
  habits: { id: string; targetDaysPerWeek: number; completedDates: string[] }[],
  selectedHabitId: string = 'all',
  weeksCount = 4
): HabitWeeklyConsistencySummary {
  const shortDateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  const targetHabit =
    selectedHabitId === 'all' ? null : habits.find((h) => h.id === selectedHabitId) ?? null;
  const scopedHabits = targetHabit ? [targetHabit] : habits;

  const today = new Date();
  const baseDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const points: HabitWeeklyPoint[] = [];

  for (let w = weeksCount - 1; w >= 0; w--) {
    const startOffset = -(w * 7 + 6);
    const endOffset = -(w * 7);

    const startDate = new Date(baseDate);
    startDate.setDate(baseDate.getDate() + startOffset);

    const endDate = new Date(baseDate);
    endDate.setDate(baseDate.getDate() + endOffset);

    const bucketIsoDates: string[] = [];
    for (let offset = startOffset; offset <= endOffset; offset++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + offset);
      bucketIsoDates.push(formatISODate(d));
    }
    const bucketSet = new Set(bucketIsoDates);

    let completed = 0;
    let possible = 0;
    for (const habit of scopedHabits) {
      const uniqueCompleted = new Set(habit.completedDates);
      for (const iso of bucketSet) {
        if (uniqueCompleted.has(iso)) {
          completed += 1;
        }
      }
      possible += Math.max(1, Math.min(7, habit.targetDaysPerWeek || 7));
    }

    const rate = possible > 0 ? Math.min(100, Math.round((completed / possible) * 100)) : 0;
    const weekNumber = weeksCount - w;
    const label = w === 0 ? 'This wk' : `W${weekNumber}`;
    const rangeLabel = `${shortDateFmt.format(startDate)} – ${shortDateFmt.format(endDate)}`;

    points.push({
      id: `week-${weekNumber}`,
      label,
      rangeLabel,
      rate,
      completed,
      possible,
    });
  }

  const averageRate =
    points.length > 0
      ? Math.round(points.reduce((sum, p) => sum + p.rate, 0) / points.length)
      : 0;
  const weekDelta =
    points.length >= 2 ? points[points.length - 1].rate - points[points.length - 2].rate : 0;

  return {
    points,
    averageRate,
    weekDelta,
  };
}


