import React, { useEffect, useState } from 'react';
import { Award, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { HabitMilestoneAlert } from '../utils/habitMilestones';

interface HabitMilestoneToastProps {
  alert: HabitMilestoneAlert | null;
  animationsEnabled: boolean;
  showViewHabitsAction: boolean;
  onViewHabits: () => void;
  onDismiss: () => void;
}

export function HabitMilestoneToast({
  alert,
  animationsEnabled,
  showViewHabitsAction,
  onViewHabits,
  onDismiss,
}: HabitMilestoneToastProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = animationsEnabled && !prefersReducedMotion;
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!alert || paused) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 9000);
    return () => window.clearTimeout(timer);
  }, [alert, paused, onDismiss]);

  return (
    <div
      className="fixed bottom-5 right-5 z-50 w-[min(380px,calc(100vw-2.5rem))] pointer-events-none"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence>
        {alert && (
          <motion.div
            key={alert.id}
            role="status"
            initial={shouldAnimate ? { opacity: 0, y: 14 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldAnimate ? { opacity: 0, y: 10 } : undefined}
            transition={shouldAnimate ? { duration: 0.2, ease: [0.16, 1, 0.3, 1] } : { duration: 0 }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            className="pointer-events-auto p-4 border shadow-lg flex flex-col gap-3"
            style={{
              backgroundColor: 'var(--los-surface)',
              borderColor: 'color-mix(in srgb, var(--los-accent) 42%, var(--los-border))',
              borderRadius: 'var(--los-radius)',
              color: 'var(--los-text)',
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Award
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: 'var(--los-accent)' }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium" style={{ color: 'var(--los-accent)' }}>
                    Habit Milestone Summary
                  </div>
                  <div className="text-sm font-display font-semibold leading-snug mt-0.5 truncate">
                    {alert.habitName} · {alert.milestoneDays}-day streak
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss milestone notification"
                className="p-1 -mr-1 -mt-1 transition-opacity hover:opacity-75 cursor-pointer shrink-0"
                style={{ color: 'var(--los-text-muted)' }}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div
              className="grid grid-cols-3 gap-2 py-2.5 border-y"
              style={{ borderColor: 'var(--los-border)' }}
            >
              <div>
                <div className="text-[11px]" style={{ color: 'var(--los-text-muted)' }}>
                  4-wk rate
                </div>
                <div className="font-mono-tabular text-sm font-semibold mt-0.5">
                  {alert.consistencyRate30d}%
                </div>
              </div>
              <div>
                <div className="text-[11px]" style={{ color: 'var(--los-text-muted)' }}>
                  Total logged
                </div>
                <div className="font-mono-tabular text-sm font-semibold mt-0.5">
                  {alert.totalLoggedDays}d
                </div>
              </div>
              <div>
                <div className="text-[11px]" style={{ color: 'var(--los-text-muted)' }}>
                  Next target
                </div>
                <div className="font-mono-tabular text-sm font-semibold mt-0.5">
                  {alert.nextMilestone ? `${alert.nextMilestone}d` : 'Max tier'}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate" style={{ color: 'var(--los-text-muted)' }}>
                {alert.nextMilestone && alert.daysToNext !== null
                  ? `${alert.daysToNext} more ${alert.daysToNext === 1 ? 'day' : 'days'} to reach ${alert.nextMilestone}d`
                  : `All-time best: ${alert.longestStreak} days`}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {showViewHabitsAction && (
                  <button
                    type="button"
                    onClick={() => {
                      onViewHabits();
                      onDismiss();
                    }}
                    className="px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--los-accent)',
                      color: 'var(--los-accent-fg)',
                      borderRadius: 'var(--los-radius-sm)',
                    }}
                  >
                    View Habits
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
