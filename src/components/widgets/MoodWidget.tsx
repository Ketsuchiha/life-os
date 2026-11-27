import React, { useState } from 'react';
import type { MoodEntry, MoodLabel } from '../../types/lifeos';
import { formatReadableDate, getTodayISO } from '../../utils/dates';

interface MoodWidgetProps {
  logs: MoodEntry[];
  onSaveToday: (mood: MoodLabel, note: string) => void;
}

const MOODS: MoodLabel[] = ['Focused', 'Calm', 'Energized', 'Reflective', 'Tired'];

export function MoodWidget({ logs, onSaveToday }: MoodWidgetProps) {
  const today = getTodayISO();
  const existingToday = logs.find((m) => m.date === today);

  const [selectedMood, setSelectedMood] = useState<MoodLabel>(existingToday?.mood ?? 'Focused');
  const [note, setNote] = useState(existingToday?.note ?? '');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveToday(selectedMood, note.trim());
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Select today's mood">
        {MOODS.map((mood) => {
          const active = selectedMood === mood;
          return (
            <button
              key={mood}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                setSelectedMood(mood);
                onSaveToday(mood, note.trim());
              }}
              className="px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                borderRadius: 'var(--los-radius-sm)',
                backgroundColor: active ? 'var(--los-accent)' : 'var(--los-surface-muted)',
                color: active ? 'var(--los-accent-fg)' : 'var(--los-text)',
              }}
            >
              {mood}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSave} className="flex items-center gap-2">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="One-line reflection or gratitude for today..."
          aria-label="Daily reflection"
          className="los-input flex-1 min-w-0 px-3 py-2 text-xs"
        />
        <button
          type="submit"
          className="px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--los-surface-muted)',
            color: 'var(--los-text)',
            borderRadius: 'var(--los-radius-sm)',
          }}
        >
          {savedNotice ? 'Saved' : 'Save'}
        </button>
      </form>

      <div className="pt-2 border-t" style={{ borderColor: 'var(--los-border)' }}>
        <div className="text-xs font-medium mb-2" style={{ color: 'var(--los-text-muted)' }}>
          Recent check-ins
        </div>
        {logs.length === 0 ? (
          <div className="py-2 text-xs" style={{ color: 'var(--los-text-muted)' }}>
            No check-ins logged yet. Select a mood above to record today&rsquo;s state.
          </div>
        ) : (
          <ul className="space-y-1.5">
            {[...logs].reverse().slice(0, 3).map((entry) => (
              <li key={entry.date} className="flex items-baseline justify-between gap-3 text-xs">
                <div className="min-w-0 truncate">
                  <span className="font-semibold" style={{ color: 'var(--los-text)' }}>
                    {entry.mood}
                  </span>
                  {entry.note && (
                    <span style={{ color: 'var(--los-text-muted)' }}> — {entry.note}</span>
                  )}
                </div>
                <span className="font-mono-tabular shrink-0" style={{ color: 'var(--los-text-muted)' }}>
                  {formatReadableDate(entry.date)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
