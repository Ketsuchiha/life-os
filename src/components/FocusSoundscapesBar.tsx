import React, { useState } from 'react';
import {
  AudioLines,
  CloudRain,
  Coffee,
  Orbit,
  Pause,
  Play,
  SlidersHorizontal,
  Trees,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import type { FocusSoundscapesController } from '../hooks/useFocusSoundscapes';
import { SOUNDSCAPE_CATALOG, type SoundscapeId } from '../utils/soundscapeEngine';

interface FocusSoundscapesBarProps {
  controller: FocusSoundscapesController;
}

const SOUND_ICONS: Record<SoundscapeId, React.ComponentType<{ className?: string }>> = {
  rain: CloudRain,
  forest: Trees,
  white: AudioLines,
  study: Coffee,
  wind: Wind,
  orbital: Orbit,
};

export function FocusSoundscapesBar({ controller }: FocusSoundscapesBarProps) {
  const [mixerOpen, setMixerOpen] = useState(false);

  const {
    activeIds,
    isPlaying,
    masterVolume,
    channelLevels,
    toggleSound,
    togglePlayback,
    setMasterVolume,
    setChannelLevel,
    clearAll,
  } = controller;

  const activeLabels = activeIds
    .map((id) => SOUNDSCAPE_CATALOG.find((item) => item.id === id)?.shortLabel)
    .filter((label): label is string => Boolean(label));

  const statusText =
    isPlaying && activeLabels.length > 0
      ? activeLabels.join(' + ')
      : activeLabels.length > 0
        ? `Paused · ${activeLabels.join(' + ')}`
        : 'Off';

  return (
    <section
      aria-label="Focus Soundscapes controller"
      className="los-card px-4 sm:px-5 py-3.5 flex flex-col gap-3"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        {/* Left: Title + Play/Pause Primary Control + Unboxed Status */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={togglePlayback}
            aria-label={isPlaying ? 'Pause focus soundscapes' : 'Play focus soundscapes'}
            className="w-9 h-9 inline-flex items-center justify-center shrink-0 transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: isPlaying ? 'var(--los-accent)' : 'var(--los-surface-muted)',
              color: isPlaying ? 'var(--los-accent-fg)' : 'var(--los-text)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 translate-x-[0.5px]" aria-hidden="true" />
            )}
          </button>

          <div className="min-w-0">
            <div className="text-xs font-semibold leading-tight" style={{ color: 'var(--los-text)' }}>
              Focus Soundscapes
            </div>
            <div
              className="text-xs mt-0.5 truncate max-w-[200px]"
              style={{ color: isPlaying ? 'var(--los-accent)' : 'var(--los-text-muted)' }}
              title={statusText}
            >
              {statusText}
            </div>
          </div>
        </div>

        {/* Center: Loopable Sound Toggles (Layerable) */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Toggle ambient sounds"
        >
          {SOUNDSCAPE_CATALOG.map((sound) => {
            const Icon = SOUND_ICONS[sound.id];
            const selected = activeIds.includes(sound.id);
            const activeAndPlaying = selected && isPlaying;
            return (
              <button
                key={sound.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleSound(sound.id)}
                title={sound.description}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{sound.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Master Volume Slider + Layer Mixer & Clear */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 flex-1 sm:flex-none">
            <button
              type="button"
              onClick={() => setMasterVolume(masterVolume === 0 ? 50 : 0)}
              aria-label={masterVolume === 0 ? 'Unmute volume' : 'Mute volume'}
              className="p-1.5 transition-colors cursor-pointer"
              style={{ color: 'var(--los-text-muted)' }}
            >
              {masterVolume === 0 || !isPlaying ? (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <input
              type="range"
              min={0}
              max={100}
              value={masterVolume}
              onChange={(e) => setMasterVolume(Number(e.target.value))}
              aria-label="Master soundscape volume"
              className="w-24 sm:w-28 accent-[var(--los-accent)] cursor-pointer"
            />

            <span
              className="text-xs font-mono-tabular w-8 text-right shrink-0"
              style={{ color: 'var(--los-text-muted)' }}
            >
              {masterVolume}%
            </span>
          </div>

          {activeIds.length > 1 && (
            <button
              type="button"
              onClick={() => setMixerOpen((prev) => !prev)}
              aria-expanded={mixerOpen}
              aria-label="Adjust individual layer volumes"
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                borderRadius: 'var(--los-radius-sm)',
                backgroundColor: mixerOpen ? 'var(--los-accent-soft)' : 'var(--los-surface-muted)',
                color: mixerOpen ? 'var(--los-accent)' : 'var(--los-text)',
              }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mix</span>
            </button>
          )}

          {activeIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearAll();
                setMixerOpen(false);
              }}
              aria-label="Stop and clear all ambient sounds"
              title="Clear all sounds"
              className="p-1.5 transition-colors cursor-pointer"
              style={{
                borderRadius: 'var(--los-radius-sm)',
                color: 'var(--los-text-muted)',
              }}
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Optional Multi-Layer Balance Mixer when 2+ layers are blended */}
      {mixerOpen && activeIds.length > 1 && (
        <div
          className="pt-3 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5"
          style={{ borderColor: 'var(--los-border)' }}
        >
          {activeIds.map((id) => {
            const meta = SOUNDSCAPE_CATALOG.find((item) => item.id === id);
            if (!meta) return null;
            const level = channelLevels[id] ?? 80;
            return (
              <label
                key={id}
                className="flex items-center gap-2.5 text-xs"
                style={{ color: 'var(--los-text-muted)' }}
              >
                <span className="w-20 truncate font-medium" style={{ color: 'var(--los-text)' }}>
                  {meta.shortLabel}
                </span>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={level}
                  onChange={(e) => setChannelLevel(id, Number(e.target.value))}
                  aria-label={`${meta.label} layer volume`}
                  className="flex-1 min-w-[72px] accent-[var(--los-accent)] cursor-pointer"
                />
                <span className="font-mono-tabular w-8 text-right shrink-0">{level}%</span>
              </label>
            );
          })}
        </div>
      )}
    </section>
  );
}
