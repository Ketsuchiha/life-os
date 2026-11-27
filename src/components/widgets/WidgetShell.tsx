import React from 'react';
import { ArrowDown, ArrowUp, Columns2, GripVertical, Square, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { THEME_MOTION_PROFILES } from '../../data/themes';
import type { DensityMode, ThemePresetId, WidgetInstance } from '../../types/lifeos';

interface WidgetShellProps {
  widget: WidgetInstance;
  density: DensityMode;
  presetId: ThemePresetId;
  animationsEnabled: boolean;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onToggleSpan: () => void;
  onHide: () => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  children: React.ReactNode;
}

export function WidgetShell({
  widget,
  density,
  presetId,
  animationsEnabled,
  index,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onToggleSpan,
  onHide,
  onDragStart,
  onDragOver,
  onDrop,
  children,
}: WidgetShellProps) {
  const prefersReduced = useReducedMotion();
  const shouldAnimate = animationsEnabled && !prefersReduced;
  const profile = THEME_MOTION_PROFILES[presetId] ?? THEME_MOTION_PROFILES.editorial;

  const paddingClass =
    density === 'compact' ? 'p-4' : density === 'airy' ? 'p-6 sm:p-7' : 'p-5';

  return (
    <motion.div
      initial={
        shouldAnimate
          ? { opacity: 0, y: profile.enterOffsetY, x: profile.enterOffsetX }
          : false
      }
      animate={{ opacity: 1, y: 0, x: 0 }}
      transition={
        shouldAnimate
          ? {
              duration: profile.duration,
              delay: Math.min(index, 6) * profile.staggerStep,
              ease: profile.ease,
            }
          : { duration: 0 }
      }
      className={widget.span === 2 ? 'xl:col-span-2' : 'xl:col-span-1'}
    >
      <section
        draggable
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDrop={onDrop}
        className={`los-card group/widget flex flex-col h-full ${paddingClass}`}
      >
      <header className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="cursor-grab active:cursor-grabbing opacity-35 group-hover/widget:opacity-80 transition-opacity shrink-0"
            style={{ color: 'var(--los-text-muted)' }}
            title="Drag to reorder block"
            aria-hidden="true"
          >
            <GripVertical className="w-4 h-4" />
          </span>
          <h2
            className="text-base font-display font-semibold tracking-tight truncate"
            style={{ color: 'var(--los-text)' }}
          >
            {widget.title}
          </h2>
        </div>

        <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover/widget:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={isFirst}
            aria-label={`Move ${widget.title} earlier`}
            title="Move up"
            className="p-1.5 rounded transition-colors disabled:opacity-25 cursor-pointer disabled:cursor-default"
            style={{ color: 'var(--los-text-muted)' }}
          >
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={isLast}
            aria-label={`Move ${widget.title} later`}
            title="Move down"
            className="p-1.5 rounded transition-colors disabled:opacity-25 cursor-pointer disabled:cursor-default"
            style={{ color: 'var(--los-text-muted)' }}
          >
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToggleSpan}
            aria-label={widget.span === 2 ? `Resize ${widget.title} to half width` : `Resize ${widget.title} to full width`}
            title={widget.span === 2 ? 'Half width' : 'Full width'}
            className="hidden xl:inline-flex p-1.5 rounded transition-colors cursor-pointer"
            style={{ color: 'var(--los-text-muted)' }}
          >
            {widget.span === 2 ? (
              <Square className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onHide}
            aria-label={`Hide ${widget.title} widget`}
            title="Remove from canvas"
            className="p-1.5 rounded transition-colors cursor-pointer"
            style={{ color: 'var(--los-text-muted)' }}
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="flex-1">{children}</div>
      </section>
    </motion.div>
  );
}
