import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, CalendarCheck2, Check, CheckSquare, Search, X } from 'lucide-react';
import type { HabitItem, NoteDocument, TaskItem } from '../types/lifeos';
import { calculateStreak, formatReadableDate, getTodayISO } from '../utils/dates';

type SearchScope = 'all' | 'tasks' | 'notes' | 'habits';

interface SearchResultItem {
  id: string;
  kind: 'task' | 'note' | 'habit';
  title: string;
  meta: string;
  snippet?: string;
  task?: TaskItem;
  note?: NoteDocument;
  habit?: HabitItem;
}

interface GlobalSearchProps {
  tasks: TaskItem[];
  notes: NoteDocument[];
  habits: HabitItem[];
  onSelectTask: (task: TaskItem) => void;
  onToggleTask: (taskId: string) => void;
  onSelectNote: (noteId: string) => void;
  onSelectHabit: (habit: HabitItem) => void;
  onToggleHabitToday: (habitId: string, todayIso: string) => void;
}

export function GlobalSearch({
  tasks,
  notes,
  habits,
  onSelectTask,
  onToggleTask,
  onSelectNote,
  onSelectHabit,
  onToggleHabitToday,
}: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [isOpen, setIsOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const todayIso = getTodayISO();

  // Global keyboard shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMobileExpanded(true);
        setIsOpen(true);
        window.setTimeout(() => {
          inputRef.current?.focus();
          inputRef.current?.select();
        }, 0);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    if (!isOpen && !mobileExpanded) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setMobileExpanded(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isOpen, mobileExpanded]);

  const trimmed = query.trim().toLowerCase();

  const matchedTasks = useMemo(() => {
    if (!trimmed) return tasks.filter((t) => !t.completed).slice(0, 3);
    return tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(trimmed) ||
        t.category.toLowerCase().includes(trimmed) ||
        t.priority.toLowerCase().includes(trimmed)
    );
  }, [tasks, trimmed]);

  const matchedNotes = useMemo(() => {
    if (!trimmed) return notes.slice(0, 3);
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(trimmed) ||
        n.folder.toLowerCase().includes(trimmed) ||
        n.content.toLowerCase().includes(trimmed) ||
        n.checklist.some((c) => c.text.toLowerCase().includes(trimmed))
    );
  }, [notes, trimmed]);

  const matchedHabits = useMemo(() => {
    if (!trimmed) return habits.slice(0, 3);
    return habits.filter(
      (h) =>
        h.name.toLowerCase().includes(trimmed) ||
        h.cadence.toLowerCase().includes(trimmed)
    );
  }, [habits, trimmed]);

  const results = useMemo<SearchResultItem[]>(() => {
    const items: SearchResultItem[] = [];

    if (scope === 'all' || scope === 'tasks') {
      matchedTasks.forEach((task) => {
        items.push({
          id: `task-${task.id}`,
          kind: 'task',
          title: task.title,
          meta: `Task · ${task.category} · ${task.priority} priority · Due ${formatReadableDate(task.dueDate)}${
            task.completed ? ' · Completed' : ''
          }`,
          task,
        });
      });
    }

    if (scope === 'all' || scope === 'notes') {
      matchedNotes.forEach((note) => {
        let snippet: string | undefined;
        if (trimmed && note.content.toLowerCase().includes(trimmed)) {
          const idx = note.content.toLowerCase().indexOf(trimmed);
          const start = Math.max(0, idx - 32);
          const end = Math.min(note.content.length, idx + trimmed.length + 56);
          snippet = `${start > 0 ? '…' : ''}${note.content.slice(start, end)}${end < note.content.length ? '…' : ''}`;
        } else if (trimmed) {
          const matchedCheck = note.checklist.find((c) => c.text.toLowerCase().includes(trimmed));
          if (matchedCheck) {
            snippet = `Checklist: ${matchedCheck.text}`;
          }
        }
        items.push({
          id: `note-${note.id}`,
          kind: 'note',
          title: note.title || 'Untitled Page',
          meta: `Note · ${note.folder} · Updated ${formatReadableDate(note.updatedAt)}`,
          snippet,
          note,
        });
      });
    }

    if (scope === 'all' || scope === 'habits') {
      matchedHabits.forEach((habit) => {
        const streak = calculateStreak(habit.completedDates);
        const doneToday = habit.completedDates.includes(todayIso);
        items.push({
          id: `habit-${habit.id}`,
          kind: 'habit',
          title: habit.name,
          meta: `Habit · ${habit.cadence} · ${streak} ${streak === 1 ? 'day' : 'days'} streak${
            doneToday ? ' · Logged today' : ''
          }`,
          habit,
        });
      });
    }

    return items;
  }, [scope, matchedTasks, matchedNotes, matchedHabits, trimmed, todayIso]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, scope, isOpen]);

  const executeResult = (item: SearchResultItem) => {
    if (item.kind === 'task' && item.task) {
      onSelectTask(item.task);
    } else if (item.kind === 'note' && item.note) {
      onSelectNote(item.note.id);
    } else if (item.kind === 'habit' && item.habit) {
      onSelectHabit(item.habit);
    }
    setIsOpen(false);
    setMobileExpanded(false);
    inputRef.current?.blur();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setMobileExpanded(false);
      inputRef.current?.blur();
      return;
    }
    if (!isOpen) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      executeResult(results[activeIndex]);
    }
  };

  const totalMatches = matchedTasks.length + matchedNotes.length + matchedHabits.length;

  return (
    <div ref={containerRef} className="relative flex-1 max-w-md">
      {/* Mobile compact search trigger */}
      {!mobileExpanded && (
        <button
          type="button"
          onClick={() => {
            setMobileExpanded(true);
            setIsOpen(true);
            window.setTimeout(() => inputRef.current?.focus(), 0);
          }}
          aria-label="Search tasks, notes, and habits"
          className="sm:hidden p-2 rounded transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--los-surface)',
            border: '1px solid var(--los-border)',
            borderRadius: 'var(--los-radius-sm)',
            color: 'var(--los-text-muted)',
          }}
        >
          <Search className="w-4 h-4" aria-hidden="true" />
        </button>
      )}

      {/* Search Input (inline on desktop, floating overlay bar on mobile when expanded) */}
      <div
        className={`${
          mobileExpanded
            ? 'fixed inset-x-3 top-2.5 z-50 sm:static sm:inset-auto'
            : 'hidden sm:block'
        }`}
      >
        <div className="relative flex items-center">
          <Search
            className="w-3.5 h-3.5 absolute left-3 pointer-events-none"
            style={{ color: 'var(--los-text-muted)' }}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search tasks, notes, habits..."
            aria-label="Global search for tasks, notes, and habits"
            aria-expanded={isOpen}
            aria-controls="lifeos-global-search-results"
            className="los-input w-full pl-8 pr-16 py-1.5 text-xs sm:text-sm"
            style={{
              backgroundColor: 'var(--los-surface)',
            }}
          />

          <div className="absolute right-2 flex items-center gap-1">
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search query"
                className="p-1 rounded transition-colors cursor-pointer"
                style={{ color: 'var(--los-text-muted)' }}
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-mono-tabular pointer-events-none"
                style={{
                  color: 'var(--los-text-muted)',
                  border: '1px solid var(--los-border)',
                  borderRadius: 'calc(var(--los-radius-sm) - 1px)',
                  backgroundColor: 'var(--los-surface-muted)',
                }}
              >
                ⌘K
              </kbd>
            )}
            {mobileExpanded && (
              <button
                type="button"
                onClick={() => {
                  setMobileExpanded(false);
                  setIsOpen(false);
                }}
                aria-label="Close search"
                className="sm:hidden p-1 rounded cursor-pointer"
                style={{ color: 'var(--los-text-muted)' }}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Live Search Dropdown */}
        {isOpen && (
          <div
            id="lifeos-global-search-results"
            role="listbox"
            aria-label="Search results"
            className="absolute left-0 right-0 mt-2 z-50 overflow-hidden border shadow-xl"
            style={{
              backgroundColor: 'var(--los-surface)',
              borderColor: 'var(--los-border)',
              borderRadius: 'var(--los-radius)',
            }}
          >
            {/* Scope Filter Tabs */}
            <div
              className="px-3 py-2 flex items-center justify-between gap-2 border-b"
              style={{ borderColor: 'var(--los-border)', backgroundColor: 'var(--los-surface-muted)' }}
            >
              <div className="flex items-center gap-1" role="tablist" aria-label="Filter search results">
                {(
                  [
                    { id: 'all', label: 'All', count: totalMatches },
                    { id: 'tasks', label: 'Tasks', count: matchedTasks.length },
                    { id: 'notes', label: 'Notes', count: matchedNotes.length },
                    { id: 'habits', label: 'Habits', count: matchedHabits.length },
                  ] as const
                ).map((tab) => {
                  const active = scope === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setScope(tab.id)}
                      className="px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      style={{
                        borderRadius: 'calc(var(--los-radius-sm) - 2px)',
                        backgroundColor: active ? 'var(--los-surface)' : 'transparent',
                        color: active ? 'var(--los-text)' : 'var(--los-text-muted)',
                      }}
                    >
                      {tab.label}{' '}
                      <span className="font-mono-tabular opacity-75">{tab.count}</span>
                    </button>
                  );
                })}
              </div>

              <span className="hidden sm:inline text-[11px]" style={{ color: 'var(--los-text-muted)' }}>
                {trimmed ? 'Matches' : 'Quick jump'}
              </span>
            </div>

            {/* Results List */}
            <div className="max-h-[360px] overflow-y-auto divide-y" style={{ borderColor: 'var(--los-border)' }}>
              {results.length === 0 ? (
                <div className="py-8 px-4 text-center">
                  <p className="text-sm font-medium" style={{ color: 'var(--los-text)' }}>
                    No matches for “{query}”
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--los-text-muted)' }}>
                    Try searching a task title, note keyword, folder, or habit name.
                  </p>
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setScope('all');
                        inputRef.current?.focus();
                      }}
                      className="mt-3 text-xs font-medium hover:underline underline-offset-4 cursor-pointer"
                      style={{ color: 'var(--los-accent)' }}
                    >
                      Clear search
                    </button>
                  )}
                </div>
              ) : (
                results.map((item, idx) => {
                  const highlighted = idx === activeIndex;
                  const Icon =
                    item.kind === 'task'
                      ? CheckSquare
                      : item.kind === 'note'
                        ? BookOpen
                        : CalendarCheck2;
                  const habitDoneToday =
                    item.kind === 'habit' && item.habit
                      ? item.habit.completedDates.includes(todayIso)
                      : false;

                  return (
                    <div
                      key={item.id}
                      role="option"
                      aria-selected={highlighted}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors"
                      style={{
                        borderColor: 'var(--los-border)',
                        backgroundColor: highlighted ? 'var(--los-accent-soft)' : 'transparent',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => executeResult(item)}
                        className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <Icon
                          className="w-4 h-4 mt-0.5 shrink-0"
                          style={{ color: highlighted ? 'var(--los-accent)' : 'var(--los-text-muted)' }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-sm font-medium truncate ${
                              item.task?.completed ? 'line-through opacity-60' : ''
                            }`}
                            style={{ color: 'var(--los-text)' }}
                          >
                            {item.title}
                          </div>
                          <div className="text-xs truncate mt-0.5" style={{ color: 'var(--los-text-muted)' }}>
                            {item.meta}
                          </div>
                          {item.snippet && (
                            <div
                              className="text-xs truncate mt-0.5 italic"
                              style={{ color: 'var(--los-text-muted)' }}
                            >
                              {item.snippet}
                            </div>
                          )}
                        </div>
                      </button>

                      {/* Inline Quick Action */}
                      {item.kind === 'task' && item.task && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleTask(item.task!.id);
                          }}
                          aria-label={`Mark "${item.task.title}" as ${item.task.completed ? 'open' : 'complete'}`}
                          title={item.task.completed ? 'Mark open' : 'Complete task'}
                          className="w-6 h-6 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                          style={{
                            borderRadius: 'calc(var(--los-radius-sm) * 0.7)',
                            border: item.task.completed
                              ? '1px solid var(--los-accent)'
                              : '1px solid var(--los-border)',
                            backgroundColor: item.task.completed ? 'var(--los-accent)' : 'var(--los-surface)',
                            color: item.task.completed ? 'var(--los-accent-fg)' : 'var(--los-text-muted)',
                          }}
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}

                      {item.kind === 'habit' && item.habit && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleHabitToday(item.habit!.id, todayIso);
                          }}
                          className="px-2 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                          style={{
                            borderRadius: 'var(--los-radius-sm)',
                            backgroundColor: habitDoneToday ? 'var(--los-accent)' : 'var(--los-surface-muted)',
                            color: habitDoneToday ? 'var(--los-accent-fg)' : 'var(--los-text)',
                          }}
                        >
                          {habitDoneToday ? 'Logged' : 'Log today'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Quiet Keyboard Hint Footer */}
            <div
              className="px-3.5 py-2 border-t flex items-center justify-between text-[11px]"
              style={{
                borderColor: 'var(--los-border)',
                backgroundColor: 'var(--los-surface-muted)',
                color: 'var(--los-text-muted)',
              }}
            >
              <span>↑↓ Navigate · Enter Open</span>
              <span>Esc Close</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
