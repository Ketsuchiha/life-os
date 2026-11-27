import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { FocusSoundscapesController } from '../../hooks/useFocusSoundscapes';
import type { TaskItem } from '../../types/lifeos';
import { SOUNDSCAPE_CATALOG } from '../../utils/soundscapeEngine';

interface FocusTimerWidgetProps {
  tasks: TaskItem[];
  sessionsCompleted: number;
  onSessionComplete: () => void;
  soundscapes: FocusSoundscapesController;
}

const MODES = [
  { id: 'focus', label: 'Focus 25m', seconds: 25 * 60 },
  { id: 'deep', label: 'Deep 50m', seconds: 50 * 60 },
  { id: 'break', label: 'Break 5m', seconds: 5 * 60 },
] as const;

type TimerModeId = (typeof MODES)[number]['id'];

export function FocusTimerWidget({
  tasks,
  sessionsCompleted,
  onSessionComplete,
  soundscapes,
}: FocusTimerWidgetProps) {
  const [modeId, setModeId] = useState<TimerModeId>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [running, setRunning] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [syncWithTimer, setSyncWithTimer] = useState(true);

  const openTasks = tasks.filter((t) => !t.completed);
  const activeMode = MODES.find((m) => m.id === modeId) ?? MODES[0];
  const progress = Math.max(0, Math.min(100, ((activeMode.seconds - secondsLeft) / activeMode.seconds) * 100));

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (syncWithTimer) {
            soundscapes.setPlayback(false);
          }
          if (modeId !== 'break') {
            onSessionComplete();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running, modeId, onSessionComplete, syncWithTimer, soundscapes]);

  const handleToggleTimer = () => {
    const nextRunning = !running;
    setRunning(nextRunning);
    if (syncWithTimer && soundscapes.activeIds.length > 0) {
      soundscapes.setPlayback(nextRunning);
    }
  };

  const handleModeChange = (nextId: TimerModeId) => {
    const next = MODES.find((m) => m.id === nextId);
    if (!next) return;
    setRunning(false);
    if (syncWithTimer) {
      soundscapes.setPlayback(false);
    }
    setModeId(nextId);
    setSecondsLeft(next.seconds);
  };

  const handleReset = () => {
    setRunning(false);
    if (syncWithTimer) {
      soundscapes.setPlayback(false);
    }
    setSecondsLeft(activeMode.seconds);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const activeNames = soundscapes.activeIds
    .map((id) => SOUNDSCAPE_CATALOG.find((item) => item.id === id)?.shortLabel)
    .filter((label): label is string => Boolean(label));

  return (
    <div className="flex flex-col gap-4">
      <div
        className="inline-flex items-center p-0.5 self-start"
        style={{
          backgroundColor: 'var(--los-surface-muted)',
          borderRadius: 'var(--los-radius-sm)',
        }}
        role="tablist"
        aria-label="Focus timer mode"
      >
        {MODES.map((m) => {
          const active = m.id === modeId;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleModeChange(m.id)}
              className="px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                borderRadius: 'calc(var(--los-radius-sm) - 2px)',
                backgroundColor: active ? 'var(--los-surface)' : 'transparent',
                color: active ? 'var(--los-text)' : 'var(--los-text-muted)',
              }}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-end justify-between gap-4 py-1">
        <div>
          <div
            className="font-mono-tabular text-4xl font-semibold tracking-tight leading-none"
            style={{ color: 'var(--los-text)' }}
          >
            {mins}:{secs}
          </div>
          <div className="text-xs mt-2 font-mono-tabular" style={{ color: 'var(--los-text-muted)' }}>
            {sessionsCompleted} {sessionsCompleted === 1 ? 'session' : 'sessions'} logged today
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleTimer}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--los-accent)',
              color: 'var(--los-accent-fg)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            {running ? (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{running ? 'Pause' : 'Start'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset timer"
            className="p-2 transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--los-surface-muted)',
              color: 'var(--los-text)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="w-full h-1.5 overflow-hidden"
        style={{
          backgroundColor: 'var(--los-surface-muted)',
          borderRadius: '999px',
        }}
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${progress}%`,
            backgroundColor: 'var(--los-accent)',
          }}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="focus-task-select" className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
          Active intention
        </label>
        <select
          id="focus-task-select"
          value={selectedTaskId}
          onChange={(e) => setSelectedTaskId(e.target.value)}
          className="los-input w-full px-2.5 py-2 text-xs cursor-pointer"
        >
          <option value="">Unstructured deep work</option>
          {openTasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      </div>

      {/* Synchronized Ambient Soundscape Controls */}
      <div
        className="pt-3.5 border-t flex flex-col gap-2.5"
        style={{ borderColor: 'var(--los-border)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-medium truncate" style={{ color: 'var(--los-text-muted)' }}>
            Soundscape ·{' '}
            <span style={{ color: soundscapes.isPlaying ? 'var(--los-accent)' : 'var(--los-text-muted)' }}>
              {soundscapes.isPlaying && activeNames.length > 0
                ? activeNames.join(' + ')
                : activeNames.length > 0
                  ? `Paused (${activeNames.join(' + ')})`
                  : 'Muted'}
            </span>
          </div>

          <button
            type="button"
            onClick={soundscapes.togglePlayback}
            aria-label={soundscapes.isPlaying ? 'Mute ambient soundscape' : 'Play ambient soundscape'}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              backgroundColor: soundscapes.isPlaying ? 'var(--los-accent-soft)' : 'var(--los-surface-muted)',
              color: soundscapes.isPlaying ? 'var(--los-accent)' : 'var(--los-text)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            {soundscapes.isPlaying ? (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{soundscapes.isPlaying ? 'Pause' : 'Play'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Toggle focus sounds">
          {SOUNDSCAPE_CATALOG.map((opt) => {
            const selected = soundscapes.activeIds.includes(opt.id);
            const activeAndPlaying = selected && soundscapes.isPlaying;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => soundscapes.toggleSound(opt.id)}
                title={opt.description}
                className="px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  borderRadius: 'var(--los-radius-sm)',
                  backgroundColor: activeAndPlaying
                    ? 'var(--los-accent)'
                    : selected
                      ? 'var(--los-accent-soft)'
                      : 'var(--los-surface-muted)',
                  color: activeAndPlaying
                    ? 'var(--los-accent-fg)'
                    : selected
                      ? 'var(--los-accent)'
                      : 'var(--los-text)',
                }}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-4 pt-0.5">
          <label className="flex items-center gap-2 flex-1 min-w-0 text-xs" style={{ color: 'var(--los-text-muted)' }}>
            <span className="shrink-0">Volume</span>
            <input
              type="range"
              min={0}
              max={100}
              value={soundscapes.masterVolume}
              onChange={(e) => soundscapes.setMasterVolume(Number(e.target.value))}
              aria-label="Ambient soundscape volume"
              className="flex-1 min-w-[70px] accent-[var(--los-accent)] cursor-pointer"
            />
            <span className="font-mono-tabular w-8 text-right shrink-0">{soundscapes.masterVolume}%</span>
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs shrink-0 cursor-pointer" style={{ color: 'var(--los-text-muted)' }}>
            <input
              type="checkbox"
              checked={syncWithTimer}
              onChange={(e) => setSyncWithTimer(e.target.checked)}
              className="accent-[var(--los-accent)] cursor-pointer"
            />
            <span className="whitespace-nowrap">Sync timer</span>
          </label>
        </div>
      </div>
    </div>
  );
}
