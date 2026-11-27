import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Bell, BellOff, Check, Clock, Plus, Trash2, X } from 'lucide-react';
import type { TaskItem, TaskPriority } from '../../types/lifeos';
import { formatReadableDate, getTaskDueUrgency, getTodayISO, type TaskDueUrgency } from '../../utils/dates';

interface TasksWidgetProps {
  tasks: TaskItem[];
  onAdd: (title: string, category?: string, priority?: TaskPriority, dueDate?: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenFullView: () => void;
}

type TaskFilterTab = 'open' | 'due24h' | 'all' | 'done';

const NOTIFY_PREF_KEY = 'lifeos_task_alerts_browser_v1';

function readBrowserAlertPref(): boolean {
  try {
    return localStorage.getItem(NOTIFY_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function TasksWidget({ tasks, onAdd, onToggle, onDelete, onOpenFullView }: TasksWidgetProps) {
  const [filter, setFilter] = useState<TaskFilterTab>('open');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftPriority, setDraftPriority] = useState<TaskPriority>('Medium');
  const [draftDueDate, setDraftDueDate] = useState<string>(() => getTodayISO());
  const [nowTick, setNowTick] = useState<Date>(() => new Date());
  const [dismissedAlertKey, setDismissedAlertKey] = useState<string | null>(null);

  const notificationsSupported = typeof window !== 'undefined' && 'Notification' in window;
  const [browserAlertsEnabled, setBrowserAlertsEnabled] = useState<boolean>(() => {
    if (!notificationsSupported) return false;
    return readBrowserAlertPref() && Notification.permission === 'granted';
  });
  const [notificationDenied, setNotificationDenied] = useState<boolean>(
    () => notificationsSupported && Notification.permission === 'denied'
  );
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  // Re-evaluate 24h countdown window every minute
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowTick(new Date());
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const urgencyMap = useMemo(() => {
    const map = new Map<string, TaskDueUrgency>();
    for (const task of tasks) {
      map.set(task.id, getTaskDueUrgency(task.dueDate, nowTick));
    }
    return map;
  }, [tasks, nowTick]);

  const urgentOpenTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (t.completed) return false;
      const u = urgencyMap.get(t.id);
      return Boolean(u && (u.isWithin24Hours || u.isOverdue));
    });
  }, [tasks, urgencyMap]);

  const due24hCount = useMemo(
    () => urgentOpenTasks.filter((t) => urgencyMap.get(t.id)?.isWithin24Hours).length,
    [urgentOpenTasks, urgencyMap]
  );

  const overdueCount = useMemo(
    () => urgentOpenTasks.filter((t) => urgencyMap.get(t.id)?.isOverdue).length,
    [urgentOpenTasks, urgencyMap]
  );

  // Key identifying the current set of urgent tasks so dismissing resets if new urgent tasks appear
  const urgentAlertKey = useMemo(
    () => urgentOpenTasks.map((t) => t.id).sort().join('|'),
    [urgentOpenTasks]
  );

  const showAlertBanner = urgentOpenTasks.length > 0 && dismissedAlertKey !== urgentAlertKey;

  // Dispatch optional native browser Notification once per urgent task when enabled
  useEffect(() => {
    if (!browserAlertsEnabled || !notificationsSupported || Notification.permission !== 'granted') {
      return;
    }

    const newlyUrgent = urgentOpenTasks.filter((t) => !notifiedIdsRef.current.has(t.id));
    if (newlyUrgent.length === 0) return;

    for (const task of newlyUrgent) {
      notifiedIdsRef.current.add(task.id);
    }

    try {
      if (newlyUrgent.length === 1) {
        const single = newlyUrgent[0];
        const info = urgencyMap.get(single.id);
        new Notification('Upcoming task deadline', {
          body: `${single.title}${info?.label ? ` (${info.label})` : ''}`,
          tag: `lifeos-task-${single.id}`,
        });
      } else {
        new Notification(`${newlyUrgent.length} tasks due within 24 hours`, {
          body: newlyUrgent
            .slice(0, 3)
            .map((t) => t.title)
            .join(' · '),
          tag: 'lifeos-tasks-24h-summary',
        });
      }
    } catch {
      // Ignore Notification constructor errors in restricted contexts
    }
  }, [browserAlertsEnabled, notificationsSupported, urgentOpenTasks, urgencyMap]);

  const handleToggleBrowserAlerts = async () => {
    if (!notificationsSupported) return;
    if (browserAlertsEnabled) {
      setBrowserAlertsEnabled(false);
      try {
        localStorage.setItem(NOTIFY_PREF_KEY, 'false');
      } catch {
        // Ignore storage errors
      }
      return;
    }

    if (Notification.permission === 'granted') {
      setBrowserAlertsEnabled(true);
      setNotificationDenied(false);
      try {
        localStorage.setItem(NOTIFY_PREF_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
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
        try {
          localStorage.setItem(NOTIFY_PREF_KEY, 'true');
        } catch {
          // Ignore storage errors
        }
      } else if (permission === 'denied') {
        setNotificationDenied(true);
      }
    } catch {
      // Ignore permission prompt failures
    }
  };

  const filtered = useMemo(() => {
    const base = tasks.filter((t) => {
      if (filter === 'open') return !t.completed;
      if (filter === 'due24h') {
        if (t.completed) return false;
        const u = urgencyMap.get(t.id);
        return Boolean(u && (u.isWithin24Hours || u.isOverdue));
      }
      if (filter === 'done') return t.completed;
      return true;
    });

    // Prioritize overdue and due-within-24h tasks at the top for Open / Due 24h views
    if (filter === 'open' || filter === 'due24h') {
      return [...base].sort((a, b) => {
        const rank = (task: TaskItem) => {
          const u = urgencyMap.get(task.id);
          if (u?.isOverdue) return 0;
          if (u?.isWithin24Hours) return 1;
          return 2;
        };
        const diff = rank(a) - rank(b);
        if (diff !== 0) return diff;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }

    return base;
  }, [tasks, filter, urgencyMap]);

  const visibleTasks = filtered.slice(0, 6);
  const completedCount = tasks.filter((t) => t.completed).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    onAdd(draftTitle, 'Personal', draftPriority, draftDueDate || getTodayISO());
    setDraftTitle('');
  };

  const alertSummaryText =
    overdueCount > 0 && due24hCount > 0
      ? `${overdueCount} overdue · ${due24hCount} due within 24h`
      : overdueCount > 0
        ? `${overdueCount} ${overdueCount === 1 ? 'task overdue' : 'tasks overdue'}`
        : `${due24hCount} ${due24hCount === 1 ? 'task' : 'tasks'} due within 24 hours`;

  const hasOverdue = overdueCount > 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Local Deadline Alert Strip (Within 24 Hours / Overdue) */}
      {showAlertBanner && (
        <div
          role="status"
          aria-live="polite"
          className="px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors"
          style={{
            borderRadius: 'var(--los-radius-sm)',
            backgroundColor: hasOverdue
              ? 'color-mix(in srgb, #DC2626 9%, var(--los-surface))'
              : 'color-mix(in srgb, #D97706 10%, var(--los-surface))',
            border: hasOverdue
              ? '1px solid color-mix(in srgb, #DC2626 30%, var(--los-border))'
              : '1px solid color-mix(in srgb, #D97706 32%, var(--los-border))',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {hasOverdue ? (
              <AlertTriangle
                className="w-4 h-4 shrink-0 text-red-700 dark:text-red-400"
                aria-hidden="true"
              />
            ) : (
              <Clock
                className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-400"
                aria-hidden="true"
              />
            )}
            <span className="text-xs font-medium truncate" style={{ color: 'var(--los-text)' }}>
              {alertSummaryText}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {filter !== 'due24h' && (
              <button
                type="button"
                onClick={() => setFilter('due24h')}
                className="px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  borderRadius: 'calc(var(--los-radius-sm) - 1px)',
                  backgroundColor: 'var(--los-surface)',
                  color: 'var(--los-text)',
                  border: '1px solid var(--los-border)',
                }}
              >
                Focus
              </button>
            )}

            {notificationsSupported && (
              <button
                type="button"
                onClick={handleToggleBrowserAlerts}
                title={
                  notificationDenied
                    ? 'Browser notifications are blocked in site settings'
                    : browserAlertsEnabled
                      ? 'Disable browser deadline notifications'
                      : 'Enable local browser notifications for 24h deadlines'
                }
                aria-label={
                  browserAlertsEnabled
                    ? 'Disable browser deadline notifications'
                    : 'Enable browser deadline notifications'
                }
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  borderRadius: 'calc(var(--los-radius-sm) - 1px)',
                  backgroundColor: browserAlertsEnabled ? 'var(--los-accent-soft)' : 'transparent',
                  color: browserAlertsEnabled ? 'var(--los-accent)' : 'var(--los-text-muted)',
                }}
              >
                {browserAlertsEnabled ? (
                  <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {notificationDenied ? 'Blocked' : browserAlertsEnabled ? 'Alerts on' : 'Notify'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setDismissedAlertKey(urgentAlertKey)}
              aria-label="Dismiss upcoming deadline alert"
              className="p-1 transition-colors cursor-pointer"
              style={{ color: 'var(--los-text-muted)' }}
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Filter Bar + Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex items-center p-0.5 rounded-[var(--los-radius-sm)]"
          style={{ backgroundColor: 'var(--los-surface-muted)' }}
          role="tablist"
          aria-label="Filter tasks"
        >
          {(
            [
              { id: 'open', label: 'Open' },
              {
                id: 'due24h',
                label: urgentOpenTasks.length > 0 ? `Due 24h (${urgentOpenTasks.length})` : 'Due 24h',
              },
              { id: 'all', label: 'All' },
              { id: 'done', label: 'Done' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className="px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer font-mono-tabular"
                style={{
                  borderRadius: 'calc(var(--los-radius-sm) - 2px)',
                  backgroundColor: active ? 'var(--los-surface)' : 'transparent',
                  color: active ? 'var(--los-text)' : 'var(--los-text-muted)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--los-text-muted)' }}>
          <span className="font-mono-tabular">
            {completedCount}/{tasks.length} done
          </span>
          <button
            type="button"
            onClick={onOpenFullView}
            className="font-medium underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            style={{ color: 'var(--los-accent)' }}
          >
            View all
          </button>
        </div>
      </div>

      {/* Quick Add Form with Due Date */}
      <form onSubmit={handleSubmit} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <input
          type="text"
          value={draftTitle}
          onChange={(e) => setDraftTitle(e.target.value)}
          placeholder="Add a priority task..."
          aria-label="New task title"
          className="los-input flex-1 min-w-[140px] px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={draftDueDate}
          onChange={(e) => setDraftDueDate(e.target.value)}
          aria-label="Task due date"
          className="los-input px-2 py-2 text-xs font-mono-tabular shrink-0 cursor-pointer"
        />
        <select
          value={draftPriority}
          onChange={(e) => setDraftPriority(e.target.value as TaskPriority)}
          aria-label="Task priority"
          className="los-input px-2 py-2 text-xs font-medium shrink-0 cursor-pointer"
        >
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--los-accent)',
            color: 'var(--los-accent-fg)',
            borderRadius: 'var(--los-radius-sm)',
          }}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </form>

      {/* Task List with Direct 24-Hour Visual Highlights */}
      {visibleTasks.length === 0 ? (
        <div
          className="py-6 text-center text-sm border-t"
          style={{ color: 'var(--los-text-muted)', borderColor: 'var(--los-border)' }}
        >
          {tasks.length === 0
            ? 'No tasks yet. Add your first priority above.'
            : filter === 'due24h'
              ? 'No open tasks due within the next 24 hours.'
              : filter === 'open'
                ? 'All current priorities are checked off.'
                : 'No tasks match this filter yet.'}
        </div>
      ) : (
        <ul className="space-y-1.5">
          {visibleTasks.map((task) => {
            const urgency = urgencyMap.get(task.id);
            const isUrgent24h = !task.completed && Boolean(urgency?.isWithin24Hours);
            const isOverdue = !task.completed && Boolean(urgency?.isOverdue);
            const isHighlighted = isUrgent24h || isOverdue;

            return (
              <li
                key={task.id}
                className={`group flex items-start justify-between gap-3 px-2.5 py-2.5 transition-colors ${
                  isHighlighted ? 'border' : 'border-b last:border-b-0'
                }`}
                style={{
                  borderRadius: isHighlighted ? 'var(--los-radius-sm)' : '0px',
                  backgroundColor: isOverdue
                    ? 'color-mix(in srgb, #DC2626 8%, transparent)'
                    : isUrgent24h
                      ? 'color-mix(in srgb, #D97706 9%, transparent)'
                      : 'transparent',
                  borderColor: isOverdue
                    ? 'color-mix(in srgb, #DC2626 28%, var(--los-border))'
                    : isUrgent24h
                      ? 'color-mix(in srgb, #D97706 30%, var(--los-border))'
                      : 'var(--los-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => onToggle(task.id)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
                >
                  <span
                    className="mt-0.5 w-4 h-4 flex items-center justify-center shrink-0 transition-colors"
                    style={{
                      borderRadius: 'calc(var(--los-radius-sm) * 0.65)',
                      border: task.completed
                        ? '1px solid var(--los-accent)'
                        : isOverdue
                          ? '1px solid #DC2626'
                          : isUrgent24h
                            ? '1px solid #D97706'
                            : '1px solid var(--los-border)',
                      backgroundColor: task.completed ? 'var(--los-accent)' : 'transparent',
                      color: 'var(--los-accent-fg)',
                    }}
                  >
                    {task.completed && <Check className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />}
                  </span>

                  <span className="flex flex-col min-w-0">
                    <span
                      className={`text-sm leading-snug ${task.completed ? 'line-through opacity-55' : ''}`}
                      style={{ color: 'var(--los-text)' }}
                    >
                      {task.title}
                    </span>

                    <span
                      className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs mt-0.5"
                      style={{ color: 'var(--los-text-muted)' }}
                    >
                      <span>{task.category}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={task.priority === 'High' && !task.completed ? 'font-semibold' : ''}
                        style={{
                          color:
                            task.priority === 'High' && !task.completed
                              ? 'var(--los-accent)'
                              : 'var(--los-text-muted)',
                        }}
                      >
                        {task.priority} priority
                      </span>
                      <span aria-hidden="true">·</span>
                      {isOverdue ? (
                        <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-red-700 dark:text-red-400">
                          <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{urgency?.label}</span>
                        </span>
                      ) : isUrgent24h ? (
                        <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-amber-700 dark:text-amber-400">
                          <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{urgency?.label}</span>
                        </span>
                      ) : (
                        <span className="font-mono-tabular">{formatReadableDate(task.dueDate)}</span>
                      )}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onDelete(task.id)}
                  aria-label={`Delete task ${task.title}`}
                  className="p-1.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity rounded cursor-pointer"
                  style={{ color: 'var(--los-text-muted)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
