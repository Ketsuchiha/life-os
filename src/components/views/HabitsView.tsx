import React, { useMemo, useState } from 'react';
import { Award, Check, Flame, Plus, Trash2 } from 'lucide-react';
import type { HabitMilestoneAlertsController } from '../../hooks/useHabitMilestoneAlerts';
import type { HabitItem, ThemeSettings } from '../../types/lifeos';
import { computeHabitStreakStats, getRecentDays } from '../../utils/dates';
import { HabitMilestoneBanner } from '../HabitMilestoneBanner';
import { HabitConsistencyChart } from '../widgets/HabitConsistencyChart';

interface HabitsViewProps {
  habits: HabitItem[];
  theme: ThemeSettings;
  milestoneAlerts: HabitMilestoneAlertsController;
  onToggleDate: (habitId: string, isoDate: string) => void;
  onAdd: (name: string, cadence: string, targetDaysPerWeek: number) => void;
  onDelete: (habitId: string) => void;
}

export function HabitsView({ habits, theme, milestoneAlerts, onToggleDate, onAdd, onDelete }: HabitsViewProps) {
  const [range, setRange] = useState<7 | 14>(14);
  const [name, setName] = useState('');
  const [cadence, setCadence] = useState('Daily · 15 min');
  const [targetDays, setTargetDays] = useState('7');

  const days = getRecentDays(range);

  const habitStats = useMemo(
    () =>
      habits.map((habit) => ({
        habit,
        stats: computeHabitStreakStats(habit.completedDates),
      })),
    [habits]
  );

  const totalPossible = habits.length * range;
  const totalChecked = habits.reduce(
    (sum, h) => sum + days.filter((d) => h.completedDates.includes(d.iso)).length,
    0
  );
  const overallRate = totalPossible > 0 ? Math.round((totalChecked / totalPossible) * 100) : 0;

  const activeStreakCount = habitStats.filter((item) => item.stats.currentStreak > 0).length;
  const topActiveStreak = habitStats.reduce((max, item) => Math.max(max, item.stats.currentStreak), 0);
  const allTimeRecord = habitStats.reduce((max, item) => Math.max(max, item.stats.longestStreak), 0);
  const dueTodayCount = habitStats.filter((item) => item.stats.isAtRiskToday).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name, cadence, Math.max(1, Math.min(7, Number(targetDays) || 7)));
    setName('');
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight" style={{ color: 'var(--los-text)' }}>
            Habits & Routines
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--los-text-muted)' }}>
            <span className="font-mono-tabular">{overallRate}%</span> consistency across the last{' '}
            <span className="font-mono-tabular">{range}</span> days ·{' '}
            <span className="font-mono-tabular">{habits.length}</span> active routines
          </p>
        </div>

        <div
          className="inline-flex items-center p-0.5"
          style={{ backgroundColor: 'var(--los-surface-muted)', borderRadius: 'var(--los-radius-sm)' }}
          role="tablist"
          aria-label="Habit history window"
        >
          {([7, 14] as const).map((daysCount) => {
            const active = range === daysCount;
            return (
              <button
                key={daysCount}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRange(daysCount)}
                className="px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  borderRadius: 'calc(var(--los-radius-sm) - 2px)',
                  backgroundColor: active ? 'var(--los-surface)' : 'transparent',
                  color: active ? 'var(--los-text)' : 'var(--los-text-muted)',
                }}
              >
                Last {daysCount} days
              </button>
            );
          })}
        </div>
      </div>

      {/* Unboxed Streak Summary Strip */}
      <section
        className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-6 py-4 border-y"
        style={{ borderColor: 'var(--los-border)' }}
        aria-label="Streak summary"
      >
        <div>
          <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
            Active Streaks
          </div>
          <div className="font-mono-tabular text-2xl font-semibold mt-1" style={{ color: 'var(--los-text)' }}>
            {activeStreakCount}/{habits.length}
          </div>
        </div>
        <div>
          <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
            Top Active Streak
          </div>
          <div className="font-mono-tabular text-2xl font-semibold mt-1" style={{ color: 'var(--los-text)' }}>
            {topActiveStreak} {topActiveStreak === 1 ? 'day' : 'days'}
          </div>
        </div>
        <div>
          <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
            All-Time Record
          </div>
          <div className="font-mono-tabular text-2xl font-semibold mt-1" style={{ color: 'var(--los-text)' }}>
            {allTimeRecord} {allTimeRecord === 1 ? 'day' : 'days'}
          </div>
        </div>
        <div>
          <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
            Due Today to Keep Alive
          </div>
          <div
            className={`font-mono-tabular text-2xl font-semibold mt-1 ${
              dueTodayCount > 0 ? 'text-amber-600 dark:text-amber-400' : ''
            }`}
            style={dueTodayCount === 0 ? { color: 'var(--los-accent)' } : undefined}
          >
            {dueTodayCount === 0 ? 'All logged' : `${dueTodayCount} due`}
          </div>
        </div>
      </section>

      <HabitMilestoneBanner controller={milestoneAlerts} />

      <form onSubmit={handleSubmit} className="los-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add a daily habit or ritual..."
          aria-label="Habit name"
          className="los-input md:col-span-5 px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={cadence}
          onChange={(e) => setCadence(e.target.value)}
          placeholder="Cadence note"
          aria-label="Habit cadence"
          className="los-input md:col-span-4 px-3 py-2 text-sm"
        />
        <select
          value={targetDays}
          onChange={(e) => setTargetDays(e.target.value)}
          aria-label="Weekly target days"
          className="los-input md:col-span-2 px-3 py-2 text-sm cursor-pointer"
        >
          <option value="7">7 days / week</option>
          <option value="6">6 days / week</option>
          <option value="5">5 days / week</option>
          <option value="4">4 days / week</option>
          <option value="3">3 days / week</option>
        </select>
        <button
          type="submit"
          className="md:col-span-1 inline-flex items-center justify-center gap-1 px-4 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: 'var(--los-accent)',
            color: 'var(--los-accent-fg)',
            borderRadius: 'var(--los-radius-sm)',
          }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add</span>
        </button>
      </form>

      <div className="los-card overflow-hidden p-4">
        {habits.length === 0 ? (
          <div className="py-12 text-center text-sm" style={{ color: 'var(--los-text-muted)' }}>
            No routines defined yet. Add your first habit above to start tracking streaks.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--los-border)' }}>
                  <th className="py-2.5 pr-4 text-xs font-medium min-w-[200px]" style={{ color: 'var(--los-text-muted)' }}>
                    Habit
                  </th>
                  {days.map((d) => (
                    <th
                      key={d.iso}
                      className="py-2 px-1 text-center text-[11px] font-medium"
                      style={{ color: d.isToday ? 'var(--los-accent)' : 'var(--los-text-muted)' }}
                    >
                      <div>{d.shortDay}</div>
                      <div className="font-mono-tabular opacity-80">{d.dayNum}</div>
                    </th>
                  ))}
                  <th className="py-2.5 pl-4 text-right text-xs font-medium whitespace-nowrap" style={{ color: 'var(--los-text-muted)' }}>
                    Rate
                  </th>
                  <th className="py-2.5 pl-4 text-right text-xs font-medium whitespace-nowrap" style={{ color: 'var(--los-text-muted)' }}>
                    Streak
                  </th>
                  <th className="py-2.5 pl-4 text-right text-xs font-medium whitespace-nowrap" style={{ color: 'var(--los-text-muted)' }}>
                    Best
                  </th>
                  <th className="py-2.5 pl-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--los-border)' }}>
                {habitStats.map(({ habit, stats }) => {
                  const {
                    currentStreak,
                    longestStreak,
                    isAtRiskToday,
                    isPersonalBest,
                    milestoneLabel,
                  } = stats;
                  const hitsInRange = days.filter((d) => habit.completedDates.includes(d.iso)).length;
                  const rate = Math.round((hitsInRange / range) * 100);

                  const streakNote = isAtRiskToday
                    ? 'Due today'
                    : milestoneLabel
                      ? milestoneLabel
                      : isPersonalBest
                        ? 'Personal best'
                        : currentStreak === 0
                          ? 'Start today'
                          : 'Logged today';

                  return (
                    <tr key={habit.id} className="group" style={{ borderColor: 'var(--los-border)' }}>
                      <td className="py-3 pr-4">
                        <div className="text-sm font-medium" style={{ color: 'var(--los-text)' }}>
                          {habit.name}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                          {habit.cadence} · Target {habit.targetDaysPerWeek}d/wk
                        </div>
                      </td>
                      {days.map((d) => {
                        const checked = habit.completedDates.includes(d.iso);
                        return (
                          <td key={d.iso} className="py-2.5 px-1 text-center">
                            <button
                              type="button"
                              onClick={() => onToggleDate(habit.id, d.iso)}
                              aria-label={`${habit.name} on ${d.iso}`}
                              aria-pressed={checked}
                              className="w-7 h-7 mx-auto flex items-center justify-center transition-colors duration-150 cursor-pointer"
                              style={{
                                borderRadius: 'var(--los-radius-sm)',
                                backgroundColor: checked ? 'var(--los-accent)' : 'var(--los-surface-muted)',
                                color: checked ? 'var(--los-accent-fg)' : 'transparent',
                                border: d.isToday && !checked ? '1px solid var(--los-accent)' : '1px solid transparent',
                              }}
                            >
                              <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-3 pl-4 text-right font-mono-tabular text-xs" style={{ color: 'var(--los-text-muted)' }}>
                        {rate}%
                      </td>
                      <td className="py-3 pl-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1 font-mono-tabular text-xs font-semibold">
                          {currentStreak > 0 && (
                            milestoneLabel && !isAtRiskToday ? (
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
                          className={`text-[11px] mt-0.5 ${
                            isAtRiskToday ? 'text-amber-600 dark:text-amber-400' : ''
                          }`}
                          style={
                            !isAtRiskToday
                              ? {
                                  color:
                                    milestoneLabel || isPersonalBest
                                      ? 'var(--los-accent)'
                                      : 'var(--los-text-muted)',
                                }
                              : undefined
                          }
                        >
                          {streakNote}
                        </div>
                      </td>
                      <td className="py-3 pl-4 text-right font-mono-tabular text-xs whitespace-nowrap" style={{ color: 'var(--los-text-muted)' }}>
                        {longestStreak} {longestStreak === 1 ? 'day' : 'days'}
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => onDelete(habit.id)}
                          aria-label={`Delete ${habit.name}`}
                          className="p-1.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                          style={{ color: 'var(--los-text-muted)' }}
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4">
          <HabitConsistencyChart habits={habits} theme={theme} />
        </div>
      </div>
    </div>
  );
}
