import React, { useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { ReadingItem } from '../../types/lifeos';

interface ReadingWidgetProps {
  items: ReadingItem[];
  onUpdateProgress: (id: string, delta: number) => void;
  onAdd: (title: string, author: string, kind: ReadingItem['kind'], totalUnits: number) => void;
  onDelete: (id: string) => void;
}

export function ReadingWidget({ items, onUpdateProgress, onAdd, onDelete }: ReadingWidgetProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [kind, setKind] = useState<ReadingItem['kind']>('Book');
  const [totalUnits, setTotalUnits] = useState('300');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Number(totalUnits);
    if (!title.trim() || !Number.isFinite(total) || total <= 0) return;
    onAdd(title, author, kind, total);
    setTitle('');
    setAuthor('');
    setShowAdd(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-mono-tabular" style={{ color: 'var(--los-text-muted)' }}>
          {items.length} active {items.length === 1 ? 'item' : 'items'}
        </span>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          style={{ color: 'var(--los-accent)' }}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showAdd ? 'Cancel' : 'Add title'}</span>
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleSubmit} className="grid grid-cols-12 gap-2 pb-2 border-b" style={{ borderColor: 'var(--los-border)' }}>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Book or course title..."
            aria-label="Title"
            className="los-input col-span-12 sm:col-span-6 px-2.5 py-1.5 text-xs"
            autoFocus
          />
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Author"
            aria-label="Author"
            className="los-input col-span-6 sm:col-span-6 px-2.5 py-1.5 text-xs"
          />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as ReadingItem['kind'])}
            aria-label="Item type"
            className="los-input col-span-4 px-2 py-1.5 text-xs cursor-pointer"
          >
            <option value="Book">Book</option>
            <option value="Course">Course</option>
            <option value="Essay">Essay</option>
          </select>
          <input
            type="number"
            min={1}
            value={totalUnits}
            onChange={(e) => setTotalUnits(e.target.value)}
            placeholder="Pages"
            aria-label="Total pages or lessons"
            className="los-input col-span-4 px-2 py-1.5 text-xs font-mono-tabular"
          />
          <button
            type="submit"
            className="col-span-4 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--los-accent)',
              color: 'var(--los-accent-fg)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            Add
          </button>
        </form>
      )}

      {items.length === 0 ? (
        <div className="py-6 text-center text-sm" style={{ color: 'var(--los-text-muted)' }}>
          Your reading shelf is empty. Add a book or course to track progress.
        </div>
      ) : (
        <ul className="divide-y" style={{ borderColor: 'var(--los-border)' }}>
          {items.map((item) => {
            const pct = Math.min(100, Math.round((item.currentUnit / Math.max(1, item.totalUnits)) * 100));
            const step = item.kind === 'Course' ? 1 : 10;
            return (
              <li
                key={item.id}
                className="group py-2.5 first:pt-0 last:pb-0 flex flex-col gap-2"
                style={{ borderColor: 'var(--los-border)' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate" style={{ color: 'var(--los-text)' }}>
                      {item.title}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                      {item.author} · {item.kind}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateProgress(item.id, -step)}
                      aria-label={`Decrease progress for ${item.title}`}
                      className="w-6 h-6 flex items-center justify-center rounded cursor-pointer"
                      style={{ backgroundColor: 'var(--los-surface-muted)', color: 'var(--los-text)' }}
                    >
                      <Minus className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateProgress(item.id, step)}
                      aria-label={`Increase progress for ${item.title}`}
                      className="w-6 h-6 flex items-center justify-center rounded cursor-pointer"
                      style={{ backgroundColor: 'var(--los-surface-muted)', color: 'var(--los-text)' }}
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="p-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                      style={{ color: 'var(--los-text-muted)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    className="flex-1 h-1.5 overflow-hidden"
                    style={{ backgroundColor: 'var(--los-surface-muted)', borderRadius: '999px' }}
                  >
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: 'var(--los-accent)' }}
                    />
                  </div>
                  <span className="font-mono-tabular text-xs shrink-0" style={{ color: 'var(--los-text-muted)' }}>
                    {item.currentUnit}/{item.totalUnits} {item.unitLabel} ({pct}%)
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
