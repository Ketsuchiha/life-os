import React, { useState } from 'react';
import { Check, FileText, Plus, Trash2 } from 'lucide-react';
import type { NoteDocument } from '../../types/lifeos';
import { formatReadableDate } from '../../utils/dates';

interface NotesViewProps {
  notes: NoteDocument[];
  activeNoteId: string;
  onSelectNote: (id: string) => void;
  onCreateNote: (title?: string, folder?: string) => void;
  onUpdateNote: (id: string, patch: Partial<NoteDocument>) => void;
  onDeleteNote: (id: string) => void;
}

export function NotesView({
  notes,
  activeNoteId,
  onSelectNote,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
}: NotesViewProps) {
  const [newCheckItem, setNewCheckItem] = useState('');
  const activeNote = notes.find((n) => n.id === activeNoteId) ?? notes[0];

  const handleAddCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNote || !newCheckItem.trim()) return;
    onUpdateNote(activeNote.id, {
      checklist: [...activeNote.checklist, { id: `nc-${Date.now()}`, text: newCheckItem.trim(), done: false }],
    });
    setNewCheckItem('');
  };

  const handleToggleCheck = (itemId: string) => {
    if (!activeNote) return;
    onUpdateNote(activeNote.id, {
      checklist: activeNote.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
    });
  };

  const handleDeleteCheck = (itemId: string) => {
    if (!activeNote) return;
    onUpdateNote(activeNote.id, {
      checklist: activeNote.checklist.filter((c) => c.id !== itemId),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight" style={{ color: 'var(--los-text)' }}>
            Notebook & Journal
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--los-text-muted)' }}>
            <span className="font-mono-tabular">{notes.length}</span>{' '}
            {notes.length === 1 ? 'workspace page' : 'workspace pages'} · Saved automatically as you type
          </p>
        </div>

        <button
          type="button"
          onClick={() => onCreateNote('Untitled Page', 'Personal')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--los-accent)',
            color: 'var(--los-accent-fg)',
            borderRadius: 'var(--los-radius-sm)',
          }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Page</span>
        </button>
      </div>

      {notes.length === 0 ? (
        <div className="los-card py-14 px-6 text-center flex flex-col items-center gap-3">
          <FileText className="w-6 h-6" style={{ color: 'var(--los-text-muted)' }} aria-hidden="true" />
          <h2 className="text-base font-display font-semibold" style={{ color: 'var(--los-text)' }}>
            Your notebook is empty
          </h2>
          <p className="text-sm max-w-sm" style={{ color: 'var(--los-text-muted)' }}>
            Create your first page for meeting notes, weekly reflections, or checklists.
          </p>
          <button
            type="button"
            onClick={() => onCreateNote('Untitled Page', 'Personal')}
            className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: 'var(--los-accent)',
              color: 'var(--los-accent-fg)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Create First Page</span>
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="los-card lg:col-span-4 p-3 flex flex-col gap-1">
          <div className="px-2.5 py-1.5 text-xs font-medium" style={{ color: 'var(--los-text-muted)' }}>
            Pages
          </div>
          {notes.map((note) => {
            const active = note.id === activeNote?.id;
            return (
              <div
                key={note.id}
                className="group flex items-center justify-between gap-2 px-2.5 py-2 transition-colors"
                style={{
                  borderRadius: 'var(--los-radius-sm)',
                  backgroundColor: active ? 'var(--los-surface-muted)' : 'transparent',
                }}
              >
                <button
                  type="button"
                  onClick={() => onSelectNote(note.id)}
                  className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                >
                  <FileText
                    className="w-4 h-4 mt-0.5 shrink-0"
                    style={{ color: active ? 'var(--los-accent)' : 'var(--los-text-muted)' }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div
                      className="text-sm font-medium truncate"
                      style={{ color: 'var(--los-text)' }}
                    >
                      {note.title || 'Untitled Page'}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                      {note.folder} · <span className="font-mono-tabular">{formatReadableDate(note.updatedAt)}</span>
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteNote(note.id)}
                  aria-label={`Delete page ${note.title}`}
                  className="p-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                  style={{ color: 'var(--los-text-muted)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </aside>

        {activeNote && (
          <article className="los-card lg:col-span-8 p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--los-border)' }}>
              <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--los-text-muted)' }}>
                <input
                  type="text"
                  value={activeNote.folder}
                  onChange={(e) => onUpdateNote(activeNote.id, { folder: e.target.value })}
                  aria-label="Page folder"
                  className="bg-transparent border-0 p-0 w-24 text-xs font-medium focus:outline-none"
                  style={{ color: 'var(--los-accent)' }}
                />
                <span aria-hidden="true">·</span>
                <span>Last edited <span className="font-mono-tabular">{formatReadableDate(activeNote.updatedAt)}</span></span>
              </div>
              <span className="text-xs font-mono-tabular" style={{ color: 'var(--los-text-muted)' }}>
                {activeNote.content.trim() ? `${activeNote.content.trim().split(/\s+/).length} words` : '0 words'}
              </span>
            </div>

            <input
              type="text"
              value={activeNote.title}
              onChange={(e) => onUpdateNote(activeNote.id, { title: e.target.value })}
              placeholder="Page title"
              aria-label="Page title"
              className="bg-transparent border-0 p-0 text-2xl sm:text-3xl font-display font-semibold tracking-tight focus:outline-none"
              style={{ color: 'var(--los-text)' }}
            />

            <textarea
              value={activeNote.content}
              onChange={(e) => onUpdateNote(activeNote.id, { content: e.target.value })}
              rows={9}
              placeholder="Begin writing your notes, ideas, or weekly reflections..."
              aria-label="Page content"
              className="bg-transparent border-0 p-0 text-base leading-relaxed resize-y focus:outline-none max-w-[70ch]"
              style={{ color: 'var(--los-text)' }}
            />

            <div className="pt-5 border-t flex flex-col gap-3" style={{ borderColor: 'var(--los-border)' }}>
              <h3 className="text-sm font-display font-semibold" style={{ color: 'var(--los-text)' }}>
                Page Checklist
              </h3>

              <ul className="space-y-2">
                {activeNote.checklist.map((item) => (
                  <li key={item.id} className="group flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleCheck(item.id)}
                      className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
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
                        className={`text-sm ${item.done ? 'line-through opacity-55' : ''}`}
                        style={{ color: 'var(--los-text)' }}
                      >
                        {item.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCheck(item.id)}
                      aria-label="Delete checklist item"
                      className="p-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                      style={{ color: 'var(--los-text-muted)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleAddCheck} className="flex items-center gap-2 max-w-md mt-1">
                <input
                  type="text"
                  value={newCheckItem}
                  onChange={(e) => setNewCheckItem(e.target.value)}
                  placeholder="Add an action item..."
                  aria-label="New checklist item"
                  className="los-input flex-1 px-3 py-1.5 text-sm"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer"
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
          </article>
        )}
      </div>
      )}
    </div>
  );
}
