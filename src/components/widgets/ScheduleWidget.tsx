import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { ScheduleBlock } from '../../types/lifeos';

interface ScheduleWidgetProps {
  blocks: ScheduleBlock[];
  onAdd: (startTime: string, endTime: string, title: string, area?: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ScheduleWidget({ blocks, onAdd, onToggle, onDelete }: ScheduleWidgetProps) {
  const [showForm, setShowForm] = useState(false);
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('15:00');
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('Focus');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd(startTime, endTime, title, area);
    setTitle('');
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-mono-tabular" style={{ color: 'var(--los-text-muted)' }}>
          {blocks.filter((b) => b.completed).length}/{blocks.length} blocks completed
        </span>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          style={{ color: 'var(--los-accent)' }}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showForm ? 'Cancel' : 'Add block'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2 pb-3 border-b"
          style={{ borderColor: 'var(--los-border)' }}
        >
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            aria-label="Start time"
            className="los-input sm:col-span-3 px-2 py-1.5 text-xs font-mono-tabular"
          />
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            aria-label="End time"
            className="los-input sm:col-span-3 px-2 py-1.5 text-xs font-mono-tabular"
          />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Session title..."
            aria-label="Time block title"
            className="los-input sm:col-span-6 px-2.5 py-1.5 text-sm"
            autoFocus
          />
          <input
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Area (Work, Health...)"
            aria-label="Category area"
            className="los-input sm:col-span-8 px-2.5 py-1.5 text-xs"
          />
          <button
            type="submit"
            className="sm:col-span-4 px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: 'var(--los-accent)',
              color: 'var(--los-accent-fg)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            Add Block
          </button>
        </form>
      )}

      {blocks.length === 0 ? (
        <div className="py-6 text-center text-sm" style={{ color: 'var(--los-text-muted)' }}>
          Your schedule is wide open today. Add a time block to structure your hours.
        </div>
      ) : (
        <ol className="divide-y" style={{ borderColor: 'var(--los-border)' }}>
          {blocks.map((block) => (
            <li
              key={block.id}
              className="group flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
              style={{ borderColor: 'var(--los-border)' }}
            >
              <button
                type="button"
                onClick={() => onToggle(block.id)}
                className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
              >
                <span
                  className="font-mono-tabular text-xs shrink-0 w-[92px]"
                  style={{ color: block.completed ? 'var(--los-text-muted)' : 'var(--los-text)' }}
                >
                  {block.startTime}–{block.endTime}
                </span>
                <span className="flex flex-col min-w-0 flex-1">
                  <span
                    className={`text-sm truncate ${block.completed ? 'line-through opacity-55' : 'font-medium'}`}
                    style={{ color: 'var(--los-text)' }}
                  >
                    {block.title}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                    {block.area}
                    {block.completed ? ' · Completed' : ''}
                  </span>
                </span>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggle(block.id)}
                  aria-label={`Toggle ${block.title}`}
                  className="w-6 h-6 flex items-center justify-center rounded transition-colors cursor-pointer"
                  style={{
                    backgroundColor: block.completed ? 'var(--los-accent)' : 'var(--los-surface-muted)',
                    color: block.completed ? 'var(--los-accent-fg)' : 'var(--los-text-muted)',
                  }}
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(block.id)}
                  aria-label={`Delete ${block.title}`}
                  className="p-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                  style={{ color: 'var(--los-text-muted)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
