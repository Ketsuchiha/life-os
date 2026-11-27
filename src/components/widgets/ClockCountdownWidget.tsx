import React, { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import type { CountdownTarget } from '../../types/lifeos';
import { daysUntil, formatReadableDate } from '../../utils/dates';

interface ClockCountdownWidgetProps {
  countdown: CountdownTarget;
  onUpdateCountdown: (patch: Partial<CountdownTarget>) => void;
}

export function ClockCountdownWidget({ countdown, onUpdateCountdown }: ClockCountdownWidgetProps) {
  const [now, setNow] = useState(() => new Date());
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState(countdown.title);
  const [dateDraft, setDateDraft] = useState(countdown.targetDate);
  const [locationDraft, setLocationDraft] = useState(countdown.location);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeString = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now);

  const fullDateString = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(now);

  const remainingDays = daysUntil(countdown.targetDate);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCountdown({
      title: titleDraft.trim() || countdown.title,
      targetDate: dateDraft || countdown.targetDate,
      location: locationDraft.trim(),
    });
    setEditing(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <div className="font-mono-tabular text-3xl font-semibold tracking-tight" style={{ color: 'var(--los-text)' }}>
            {timeString}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--los-text-muted)' }}>
            {fullDateString}
          </div>
        </div>
      </div>

      <div className="pt-3 border-t" style={{ borderColor: 'var(--los-border)' }}>
        {editing ? (
          <form onSubmit={handleSave} className="flex flex-col gap-2">
            <input
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              placeholder="Milestone title"
              aria-label="Milestone title"
              className="los-input px-2.5 py-1.5 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={dateDraft}
                onChange={(e) => setDateDraft(e.target.value)}
                aria-label="Target date"
                className="los-input px-2.5 py-1.5 text-xs font-mono-tabular"
              />
              <input
                type="text"
                value={locationDraft}
                onChange={(e) => setLocationDraft(e.target.value)}
                placeholder="Location or detail"
                aria-label="Milestone detail"
                className="los-input px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-2.5 py-1 text-xs cursor-pointer"
                style={{ color: 'var(--los-text-muted)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--los-accent)',
                  color: 'var(--los-accent-fg)',
                  borderRadius: 'var(--los-radius-sm)',
                }}
              >
                Save
              </button>
            </div>
          </form>
        ) : !countdown.title ? (
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
              No upcoming milestone set yet.
            </div>
            <button
              type="button"
              onClick={() => {
                setTitleDraft('');
                setDateDraft('');
                setLocationDraft('');
                setEditing(true);
              }}
              className="px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--los-surface-muted)',
                color: 'var(--los-text)',
                borderRadius: 'var(--los-radius-sm)',
              }}
            >
              Set milestone
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-medium truncate" style={{ color: 'var(--los-text)' }}>
                {countdown.title}
              </div>
              <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                {countdown.location ? `${countdown.location} · ` : ''}
                {countdown.targetDate && (
                  <span className="font-mono-tabular">{formatReadableDate(countdown.targetDate)}</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="font-mono-tabular text-xl font-semibold" style={{ color: 'var(--los-accent)' }}>
                  {countdown.targetDate && remainingDays >= 0 ? remainingDays : 0}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--los-text-muted)' }}>
                  {remainingDays === 1 ? 'day left' : 'days left'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTitleDraft(countdown.title);
                  setDateDraft(countdown.targetDate);
                  setLocationDraft(countdown.location);
                  setEditing(true);
                }}
                aria-label="Edit countdown milestone"
                className="p-1.5 rounded cursor-pointer"
                style={{ color: 'var(--los-text-muted)' }}
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
