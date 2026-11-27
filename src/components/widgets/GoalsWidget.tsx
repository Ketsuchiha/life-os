import React, { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import type { GoalItem } from '../../types/lifeos';
import { formatReadableDate, getOffsetDateISO } from '../../utils/dates';

interface GoalsWidgetProps {
  goals: GoalItem[];
  onAddGoal: (title: string, category: string, targetDate: string) => void;
  onDeleteGoal: (goalId: string) => void;
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
  onAddMilestone: (goalId: string, title: string) => void;
  onDeleteMilestone: (goalId: string, milestoneId: string) => void;
}

export function GoalsWidget({
  goals,
  onAddGoal,
  onDeleteGoal,
  onToggleMilestone,
  onAddMilestone,
  onDeleteMilestone,
}: GoalsWidgetProps) {
  const [expandedId, setExpandedId] = useState<string | null>(() => goals[0]?.id ?? null);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategory, setGoalCategory] = useState('Personal');
  const [goalDate, setGoalDate] = useState(() => getOffsetDateISO(60));
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<string, string>>({});

  const totalMilestones = goals.reduce((acc, g) => acc + g.milestones.length, 0);
  const doneMilestones = goals.reduce(
    (acc, g) => acc + g.milestones.filter((m) => m.done).length,
    0
  );

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    onAddGoal(goalTitle, goalCategory, goalDate);
    setGoalTitle('');
    setShowAddGoal(false);
  };

  const handleCreateMilestone = (e: React.FormEvent, goalId: string) => {
    e.preventDefault();
    const text = (milestoneDrafts[goalId] ?? '').trim();
    if (!text) return;
    onAddMilestone(goalId, text);
    setMilestoneDrafts((prev) => ({ ...prev, [goalId]: '' }));
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono-tabular" style={{ color: 'var(--los-text-muted)' }}>
          {goals.length} active {goals.length === 1 ? 'goal' : 'goals'} · {doneMilestones}/{totalMilestones} milestones
        </span>
        <button
          type="button"
          onClick={() => setShowAddGoal((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          style={{ color: 'var(--los-accent)' }}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showAddGoal ? 'Cancel' : 'New goal'}</span>
        </button>
      </div>

      {showAddGoal && (
        <form
          onSubmit={handleCreateGoal}
          className="grid grid-cols-12 gap-2 pb-3 border-b"
          style={{ borderColor: 'var(--los-border)' }}
        >
          <input
            type="text"
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder="Goal title (e.g., Run a 10K)..."
            aria-label="New goal title"
            className="los-input col-span-12 sm:col-span-6 px-2.5 py-1.5 text-sm"
            autoFocus
          />
          <input
            type="text"
            value={goalCategory}
            onChange={(e) => setGoalCategory(e.target.value)}
            placeholder="Category"
            aria-label="Goal category"
            className="los-input col-span-5 sm:col-span-3 px-2.5 py-1.5 text-xs"
          />
          <input
            type="date"
            value={goalDate}
            onChange={(e) => setGoalDate(e.target.value)}
            aria-label="Goal target date"
            className="los-input col-span-7 sm:col-span-3 px-2 py-1.5 text-xs font-mono-tabular"
          />
          <div className="col-span-12 flex justify-end">
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--los-accent)',
                color: 'var(--los-accent-fg)',
                borderRadius: 'var(--los-radius-sm)',
              }}
            >
              Add Goal
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="py-6 text-center text-sm" style={{ color: 'var(--los-text-muted)' }}>
          No long-term goals yet. Create a goal above and break it into milestones.
        </div>
      ) : (
        <ul className="divide-y" style={{ borderColor: 'var(--los-border)' }}>
          {goals.map((goal) => {
            const total = goal.milestones.length;
            const completed = goal.milestones.filter((m) => m.done).length;
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            const expanded = expandedId === goal.id;

            return (
              <li
                key={goal.id}
                className="group py-3 first:pt-1 last:pb-0"
                style={{ borderColor: 'var(--los-border)' }}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : goal.id)}
                    aria-expanded={expanded}
                    className="flex items-start gap-2 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span className="mt-0.5 shrink-0" style={{ color: 'var(--los-text-muted)' }}>
                      {expanded ? (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate" style={{ color: 'var(--los-text)' }}>
                        {goal.title}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--los-text-muted)' }}>
                        {goal.category} · Target{' '}
                        <span className="font-mono-tabular">{formatReadableDate(goal.targetDate)}</span> ·{' '}
                        <span className="font-mono-tabular">
                          {completed}/{total} milestones
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="font-mono-tabular text-xs font-semibold"
                      style={{ color: pct === 100 ? 'var(--los-accent)' : 'var(--los-text)' }}
                    >
                      {pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      aria-label={`Delete goal ${goal.title}`}
                      className="p-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                      style={{ color: 'var(--los-text-muted)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div
                  className="w-full h-1.5 mt-2.5 overflow-hidden"
                  style={{ backgroundColor: 'var(--los-surface-muted)', borderRadius: '999px' }}
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: 'var(--los-accent)' }}
                  />
                </div>

                {expanded && (
                  <div className="mt-3 pl-6 flex flex-col gap-2">
                    {goal.milestones.length === 0 ? (
                      <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                        Add your first milestone below to track progress.
                      </div>
                    ) : (
                      <ul className="space-y-1.5">
                        {goal.milestones.map((m) => (
                          <li key={m.id} className="group/m flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onToggleMilestone(goal.id, m.id)}
                              className="flex items-start gap-2 text-left flex-1 min-w-0 cursor-pointer"
                            >
                              <span
                                className="mt-0.5 w-3.5 h-3.5 flex items-center justify-center shrink-0 transition-colors"
                                style={{
                                  borderRadius: 'calc(var(--los-radius-sm) * 0.55)',
                                  border: m.done ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                                  backgroundColor: m.done ? 'var(--los-accent)' : 'transparent',
                                  color: 'var(--los-accent-fg)',
                                }}
                              >
                                {m.done && <Check className="w-2.5 h-2.5" strokeWidth={2.5} aria-hidden="true" />}
                              </span>
                              <span
                                className={`text-xs leading-snug ${m.done ? 'line-through opacity-55' : ''}`}
                                style={{ color: 'var(--los-text)' }}
                              >
                                {m.title}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteMilestone(goal.id, m.id)}
                              aria-label={`Remove milestone ${m.title}`}
                              className="p-0.5 opacity-0 group-hover/m:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                              style={{ color: 'var(--los-text-muted)' }}
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    <form
                      onSubmit={(e) => handleCreateMilestone(e, goal.id)}
                      className="flex items-center gap-1.5 pt-1"
                    >
                      <input
                        type="text"
                        value={milestoneDrafts[goal.id] ?? ''}
                        onChange={(e) =>
                          setMilestoneDrafts((prev) => ({ ...prev, [goal.id]: e.target.value }))
                        }
                        placeholder="Add milestone step..."
                        aria-label={`Add milestone to ${goal.title}`}
                        className="los-input flex-1 min-w-0 px-2.5 py-1 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer"
                        style={{
                          backgroundColor: 'var(--los-surface-muted)',
                          color: 'var(--los-text)',
                          borderRadius: 'var(--los-radius-sm)',
                        }}
                      >
                        Add
                      </button>
                    </form>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
