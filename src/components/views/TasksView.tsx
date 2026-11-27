import React, { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Search, Trash2 } from 'lucide-react';
import type { TaskItem, TaskPriority } from '../../types/lifeos';
import { formatReadableDate, getTodayISO } from '../../utils/dates';

interface TasksViewProps {
  tasks: TaskItem[];
  externalSearch?: string;
  externalSearchVersion?: number;
  onAdd: (title: string, category: string, priority: TaskPriority, dueDate: string) => void;
  onToggle: (id: string) => void;
  onUpdatePriority: (id: string, priority: TaskPriority) => void;
  onDelete: (id: string) => void;
}

export function TasksView({
  tasks,
  externalSearch = '',
  externalSearchVersion = 0,
  onAdd,
  onToggle,
  onUpdatePriority,
  onDelete,
}: TasksViewProps) {
  const [search, setSearch] = useState(externalSearch);
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'done'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'All' | TaskPriority>('All');

  useEffect(() => {
    if (externalSearchVersion > 0) {
      setSearch(externalSearch);
      setStatusFilter('all');
      setPriorityFilter('All');
    }
  }, [externalSearch, externalSearchVersion]);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Work');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [dueDate, setDueDate] = useState(getTodayISO());

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter === 'open' && t.completed) return false;
      if (statusFilter === 'done' && !t.completed) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tasks, search, statusFilter, priorityFilter]);

  const openCount = tasks.filter((t) => !t.completed).length;
  const highPriorityOpen = tasks.filter((t) => !t.completed && t.priority === 'High').length;
  const doneCount = tasks.filter((t) => t.completed).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd(title, category, priority, dueDate);
    setTitle('');
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight" style={{ color: 'var(--los-text)' }}>
            Tasks & Projects
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--los-text-muted)' }}>
            <span className="font-mono-tabular">{openCount}</span> open ·{' '}
            <span className="font-mono-tabular">{highPriorityOpen}</span> high priority ·{' '}
            <span className="font-mono-tabular">{doneCount}</span> completed
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="los-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Create a new task or milestone..."
          aria-label="Task title"
          className="los-input md:col-span-5 px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Category"
          aria-label="Task category"
          className="los-input md:col-span-2 px-3 py-2 text-sm"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
          aria-label="Priority"
          className="los-input md:col-span-2 px-3 py-2 text-sm cursor-pointer"
        >
          <option value="High">High priority</option>
          <option value="Medium">Medium priority</option>
          <option value="Low">Low priority</option>
        </select>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          aria-label="Due date"
          className="los-input md:col-span-2 px-3 py-2 text-sm font-mono-tabular"
        />
        <button
          type="submit"
          className="md:col-span-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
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

      <div className="los-card overflow-hidden">
        <div
          className="p-4 flex flex-wrap items-center justify-between gap-3 border-b"
          style={{ borderColor: 'var(--los-border)' }}
        >
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--los-text-muted)' }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks or categories..."
              aria-label="Search tasks"
              className="los-input w-full pl-9 pr-3 py-1.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex items-center p-0.5"
              style={{ backgroundColor: 'var(--los-surface-muted)', borderRadius: 'var(--los-radius-sm)' }}
              role="tablist"
              aria-label="Filter by completion status"
            >
              {(['all', 'open', 'done'] as const).map((status) => {
                const active = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(status)}
                    className="px-3 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      borderRadius: 'calc(var(--los-radius-sm) - 2px)',
                      backgroundColor: active ? 'var(--los-surface)' : 'transparent',
                      color: active ? 'var(--los-text)' : 'var(--los-text-muted)',
                    }}
                  >
                    {status}
                  </button>
                );
              })}
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'All' | TaskPriority)}
              aria-label="Filter by priority"
              className="los-input px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              <option value="All">All priorities</option>
              <option value="High">High priority</option>
              <option value="Medium">Medium priority</option>
              <option value="Low">Low priority</option>
            </select>
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium" style={{ color: 'var(--los-text)' }}>
              No matching tasks found
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--los-text-muted)' }}>
              Adjust your filters or add a new priority item above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b text-xs font-medium" style={{ borderColor: 'var(--los-border)', color: 'var(--los-text-muted)' }}>
                  <th className="py-3 pl-4 pr-2 w-10">Done</th>
                  <th className="py-3 px-3">Task</th>
                  <th className="py-3 px-3 whitespace-nowrap">Category</th>
                  <th className="py-3 px-3 whitespace-nowrap">Priority</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Due</th>
                  <th className="py-3 pl-2 pr-4 text-right w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--los-border)' }}>
                {filteredTasks.map((task) => (
                  <tr key={task.id} className="group transition-colors" style={{ borderColor: 'var(--los-border)' }}>
                    <td className="py-3 pl-4 pr-2">
                      <button
                        type="button"
                        onClick={() => onToggle(task.id)}
                        aria-label={`Toggle ${task.title}`}
                        className="w-4 h-4 flex items-center justify-center transition-colors cursor-pointer"
                        style={{
                          borderRadius: 'calc(var(--los-radius-sm) * 0.65)',
                          border: task.completed ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                          backgroundColor: task.completed ? 'var(--los-accent)' : 'transparent',
                          color: 'var(--los-accent-fg)',
                        }}
                      >
                        {task.completed && <Check className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />}
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-sm ${task.completed ? 'line-through opacity-55' : 'font-medium'}`}
                        style={{ color: 'var(--los-text)' }}
                      >
                        {task.title}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs whitespace-nowrap" style={{ color: 'var(--los-text-muted)' }}>
                      {task.category}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <select
                        value={task.priority}
                        onChange={(e) => onUpdatePriority(task.id, e.target.value as TaskPriority)}
                        aria-label={`Priority for ${task.title}`}
                        className="bg-transparent text-xs font-medium cursor-pointer focus:outline-none"
                        style={{
                          color:
                            task.priority === 'High' && !task.completed ? 'var(--los-accent)' : 'var(--los-text-muted)',
                        }}
                      >
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-tabular text-xs whitespace-nowrap" style={{ color: 'var(--los-text-muted)' }}>
                      {formatReadableDate(task.dueDate)}
                    </td>
                    <td className="py-3 pl-2 pr-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDelete(task.id)}
                        aria-label={`Delete ${task.title}`}
                        className="p-1.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                        style={{ color: 'var(--los-text-muted)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
