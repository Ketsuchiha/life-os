import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { NoteDocument } from '../../types/lifeos';
import { formatReadableDate } from '../../utils/dates';

interface NotesWidgetProps {
  notes: NoteDocument[];
  activeNoteId: string;
  onSelectNote: (id: string) => void;
  onCreateNote: (title?: string, folder?: string) => void;
  onUpdateNote: (id: string, patch: Partial<NoteDocument>) => void;
  onOpenFullView: () => void;
}

export function NotesWidget({
  notes,
  activeNoteId,
  onSelectNote,
  onCreateNote,
  onUpdateNote,
  onOpenFullView,
}: NotesWidgetProps) {
  const [newCheckItem, setNewCheckItem] = useState('');
  const activeNote = notes.find((n) => n.id === activeNoteId) ?? notes[0];

  if (!activeNote) {
    return (
      <div className="py-6 text-center flex flex-col items-center gap-2.5">
        <p className="text-sm" style={{ color: 'var(--los-text-muted)' }}>
          No notes yet. Start a scratchpad or journal entry to capture ideas.
        </p>
        <button
          type="button"
          onClick={() => onCreateNote('Untitled Note', 'Personal')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: 'var(--los-accent)',
            color: 'var(--los-accent-fg)',
            borderRadius: 'var(--los-radius-sm)',
          }}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Note</span>
        </button>
      </div>
    );
  }

  const handleToggleChecklist = (itemId: string) => {
    const nextList = activeNote.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    onUpdateNote(activeNote.id, { checklist: nextList });
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckItem.trim()) return;
    const nextList = [
      ...activeNote.checklist,
      { id: `nc-${Date.now()}`, text: newCheckItem.trim(), done: false },
    ];
    onUpdateNote(activeNote.id, { checklist: nextList });
    setNewCheckItem('');
  };

  const handleDeleteChecklistItem = (itemId: string) => {
    onUpdateNote(activeNote.id, {
      checklist: activeNote.checklist.filter((c) => c.id !== itemId),
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--los-border)' }}>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {notes.slice(0, 4).map((note) => {
            const active = note.id === activeNote.id;
            return (
              <button
                key={note.id}
                type="button"
                onClick={() => onSelectNote(note.id)}
                className="px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  borderRadius: 'var(--los-radius-sm)',
                  backgroundColor: active ? 'var(--los-surface-muted)' : 'transparent',
                  color: active ? 'var(--los-text)' : 'var(--los-text-muted)',
                }}
              >
                {note.title}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs shrink-0">
          <span style={{ color: 'var(--los-text-muted)' }}>
            {activeNote.folder} · Updated {formatReadableDate(activeNote.updatedAt)}
          </span>
          <button
            type="button"
            onClick={onOpenFullView}
            className="font-medium hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ color: 'var(--los-accent)' }}
          >
            Open notebook
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 flex flex-col gap-2">
          <input
            type="text"
            value={activeNote.title}
            onChange={(e) => onUpdateNote(activeNote.id, { title: e.target.value })}
            aria-label="Note title"
            className="bg-transparent border-0 p-0 text-base font-display font-semibold focus:outline-none"
            style={{ color: 'var(--los-text)' }}
          />
          <textarea
            value={activeNote.content}
            onChange={(e) => onUpdateNote(activeNote.id, { content: e.target.value })}
            rows={4}
            placeholder="Write thoughts, weekly goals, or meeting notes..."
            aria-label="Note body"
            className="los-input w-full px-3 py-2.5 text-sm leading-relaxed resize-y"
          />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-2">
          <div className="text-xs font-medium" style={{ color: 'var(--los-text-muted)' }}>
            Action items
          </div>
          <ul className="space-y-1.5">
            {activeNote.checklist.map((item) => (
              <li key={item.id} className="group flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleChecklist(item.id)}
                  className="flex items-start gap-2 text-left flex-1 min-w-0 cursor-pointer"
                >
                  <span
                    className="mt-0.5 w-4 h-4 flex items-center justify-center shrink-0"
                    style={{
                      borderRadius: 'calc(var(--los-radius-sm) * 0.6)',
                      border: item.done ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                      backgroundColor: item.done ? 'var(--los-accent)' : 'transparent',
                      color: 'var(--los-accent-fg)',
                    }}
                  >
                    {item.done && <Check className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />}
                  </span>
                  <span
                    className={`text-sm leading-snug ${item.done ? 'line-through opacity-55' : ''}`}
                    style={{ color: 'var(--los-text)' }}
                  >
                    {item.text}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteChecklistItem(item.id)}
                  aria-label="Remove checklist item"
                  className="p-0.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                  style={{ color: 'var(--los-text-muted)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>

          <form onSubmit={handleAddChecklistItem} className="flex items-center gap-1.5 mt-1">
            <input
              type="text"
              value={newCheckItem}
              onChange={(e) => setNewCheckItem(e.target.value)}
              placeholder="Add checklist item..."
              aria-label="Add checklist item"
              className="los-input flex-1 min-w-0 px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              aria-label="Add item"
              className="p-1.5 transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--los-surface-muted)',
                color: 'var(--los-text)',
                borderRadius: 'var(--los-radius-sm)',
              }}
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
