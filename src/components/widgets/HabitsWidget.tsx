import React, { useMemo, useState } from 'react';
import { Award, Check, Flame, Plus, Trash2 } from 'lucide-react';
import type { HabitMilestoneAlertsController } from '../../hooks/useHabitMilestoneAlerts';
import type { HabitItem, ThemeSettings } from '../../types/lifeos';
import { computeHabitStreakStats, getRecentDays } from '../../utils/dates';
import { HabitMilestoneBanner } from '../HabitMilestoneBanner';
import { HabitConsistencyChart } from './HabitConsistencyChart';

interface HabitsWidgetProps {
  habits: HabitItem[];
  theme: ThemeSettings;
  milestoneAlerts: HabitMilestoneAlertsController;
  onToggleDate: (habitId: string, isoDate: string) => void;
  onAdd: (name: string, cadence?: string) => void;
  onDelete: (habitId: string) => void;
  onOpenFullView: () => void;
}

export function HabitsWidget({
  habits,
  theme,
  milestoneAlerts,
  onToggleDate,
  onAdd,
  onDelete,
  onOpenFullView,
}: HabitsWidgetProps) {
  const [draftName, setDraftName] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const days = getRecentDays(7);

  const habitStats = useMemo(
    () =>
      habits.map((habit) => ({
        habit,
        stats: computeHabitStreakStats(habit.completedDates),
      })),
    [habits]
  );

  const activeStreakCount = habitStats.filter((item) => item.stats.currentStreak > 0).length;
  const topActiveStreak = habitStats.reduce(
    (max, item) => Math.max(max, item.stats.currentStreak),
    0
  );
  const dueTodayCount = habitStats.filter((item) => item.stats.isAtRiskToday).length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    onAdd(draftName, 'Daily');
    setDraftName('');
    setIsAdding(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <HabitMilestoneBanner controller={milestoneAlerts} compact />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs" style={{ color: 'var(--los-text-muted)' }}>
          <span>
            <span className="font-mono-tabular font-medium" style={{ color: 'var(--los-text)' }}>
              {activeStreakCount}
            </span>{' '}
            active {activeStreakCount === 1 ? 'streak' : 'streaks'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Top{' '}
            <span className="font-mono-tabular font-medium" style={{ color: 'var(--los-text)' }}>
              {topActiveStreak} {topActiveStreak === 1 ? 'day' : 'days'}
            </span>
          </span>
          {dueTodayCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-amber-600 dark:text-amber-400">
                <span className="font-mono-tabular">{dueTodayCount}</span> due today
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => setIsAdding((v) => !v)}
            className="inline-flex items-center gap-1 font-medium hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ color: 'var(--los-text)' }}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isAdding ? 'Cancel' : 'New habit'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenFullView}
            className="font-medium hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ color: 'var(--los-accent)' }}
          >
            Full matrix
          </button>
        </div>
      </div>

      {isAdding && (
        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <input
            type="text"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder="Habit name (e.g., 20 min stretch)..."
            aria-label="New habit name"
            className="los-input flex-1 min-w-0 px-3 py-1.5 text-sm"
            autoFocus
          />
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--los-accent)',
              color: 'var(--los-accent-fg)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            Save
          </button>
        </form>
      )}

      {habits.length === 0 ? (
        <div className="py-6 text-center text-sm" style={{ color: 'var(--los-text-muted)' }}>
          No routines tracked yet. Add your first daily habit above.
        </div>
      ) : (
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--los-border)' }}>
                <th className="py-2 pr-3 text-xs font-medium" style={{ color: 'var(--los-text-muted)' }}>
                  Routine
                </th>
                {days.map((d) => (
                  <th
                    key={d.iso}
                    className="py-2 px-1 text-center text-[11px] font-medium w-10"
                    style={{ color: d.isToday ? 'var(--los-accent)' : 'var(--los-text-muted)' }}
                  >
                    <div>{d.shortDay}</div>
                    <div className="font-mono-tabular opacity-80">{d.dayNum}</div>
                  </th>
                ))}
                <th
                  className="py-2 pl-4 text-right text-xs font-medium whitespace-nowrap"
                  style={{ color: 'var(--los-text-muted)' }}
                >
                  Current Streak
                </th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--los-border)' }}>
              {habitStats.map(({ habit, stats }) => {
                const {
                  currentStreak,
                  longestStreak,
                  isAtRiskToday,
                  isPersonalBest,
                  milestoneShort,
                } = stats;

                const statusText =
                  currentStreak === 0
                    ? longestStreak > 0
                      ? `Best ${longestStreak}d`
                      : 'Start today'
                    : isAtRiskToday
                      ? `Best ${longestStreak}d · Due today`
                      : milestoneShort
                        ? `Best ${longestStreak}d · ${milestoneShort}`
                        : isPersonalBest
                          ? `Best ${longestStreak}d · Personal best`
                          : `Best ${longestStreak}d`;

                return (
                  <tr key={habit.id} className="group" style={{ borderColor: 'var(--los-border)' }}>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-sm font-medium truncate" style={{ color: 'var(--los-text)' }}>
                              {habit.name}
                            </span>
                            <span
                              className={`inline-flex items-center gap-0.5 text-xs font-mono-tabular font-semibold whitespace-nowrap shrink-0 ${
                                isAtRiskToday ? 'text-amber-600 dark:text-amber-400' : ''
                              }`}
                              style={
                                !isAtRiskToday
                                  ? { color: currentStreak > 0 ? 'var(--los-accent)' : 'var(--los-text-muted)' }
                                  : undefined
                              }
                              aria-label={`Current streak: ${currentStreak} ${currentStreak === 1 ? 'day' : 'days'}`}
                            >
                              {currentStreak > 0 && <Flame className="w-3 h-3 shrink-0" aria-hidden="true" />}
                              <span>{currentStreak}d</span>
                            </span>
                          </div>
                          <div className="text-xs truncate" style={{ color: 'var(--los-text-muted)' }}>
                            {habit.cadence}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDelete(habit.id)}
                          aria-label={`Remove habit ${habit.name}`}
                          className="p-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer shrink-0"
                          style={{ color: 'var(--los-text-muted)' }}
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                    {days.map((d) => {
                      const done = habit.completedDates.includes(d.iso);
                      return (
                        <td key={d.iso} className="py-2 px-1 text-center">
                          <button
                            type="button"
                            onClick={() => onToggleDate(habit.id, d.iso)}
                            aria-label={`${habit.name} on ${d.iso}: ${done ? 'completed' : 'not completed'}`}
                            aria-pressed={done}
                            className="w-7 h-7 mx-auto flex items-center justify-center transition-all duration-150 cursor-pointer"
                            style={{
                              borderRadius: 'var(--los-radius-sm)',
                              backgroundColor: done ? 'var(--los-accent)' : 'var(--los-surface-muted)',
                              color: done ? 'var(--los-accent-fg)' : 'transparent',
                              border: d.isToday && !done ? '1px solid var(--los-accent)' : '1px solid transparent',
                            }}
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                          </button>
                        </td>
                      );
                    })}
                    <td
                      className="py-2.5 pl-4 text-right whitespace-nowrap"
                      title={`${habit.name}: ${currentStreak} day current streak, ${longestStreak} day longest streak${
                        isAtRiskToday ? ' (log today to keep streak alive)' : ''
                      }`}
                    >
                      <div className="inline-flex items-center justify-end gap-1 font-mono-tabular text-xs font-semibold">
                        {currentStreak > 0 && (
                          milestoneShort && !isAtRiskToday ? (
                            <Award
                              className="w-3.5 h-3.5 shrink-0"
                              style={{ color: 'var(--los-accent)' }}
                              aria-hidden="true"
                            />
                          ) : (
                            <Flame
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isAtRiskToday ? 'text-amber-600 dark:text-amber-400' : ''
                              }`}
                              style={!isAtRiskToday ? { color: 'var(--los-accent)' } : undefined}
                              aria-hidden="true"
                            />
                          )
                        )}
                        <span
                          className={isAtRiskToday ? 'text-amber-600 dark:text-amber-400' : ''}
                          style={
                            !isAtRiskToday
                              ? { color: currentStreak > 0 ? 'var(--los-text)' : 'var(--los-text-muted)' }
                              : undefined
                          }
                        >
                          {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
                        </span>
                      </div>
                      <div
                        className={`text-[11px] font-mono-tabular mt-0.5 ${
                          isAtRiskToday ? 'text-amber-600 dark:text-amber-400' : ''
                        }`}
                        style={
                          !isAtRiskToday
                            ? {
                                color:
                                  milestoneShort || isPersonalBest
                                    ? 'var(--los-accent)'
                                    : 'var(--los-text-muted)',
                              }
                            : undefined
                        }
                      >
                        {statusText}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <HabitConsistencyChart habits={habits} theme={theme} />
    </div>
  );
}
