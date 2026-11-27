import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { SyncStatus } from '../hooks/useLifeOSStore';
import type { ThemePresetId } from '../types/lifeos';
import { getGreeting } from '../utils/dates';
import { ThemeLogo } from './ThemeLogo';

interface LoginTransitionOverlayProps {
  visible: boolean;
  workspaceName: string;
  presetId: ThemePresetId;
  userDisplayName?: string | null;
  syncStatus: SyncStatus;
  onComplete: () => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const LoginTransitionOverlay: React.FC<LoginTransitionOverlayProps> = ({
  visible,
  workspaceName,
  presetId,
  userDisplayName,
  syncStatus,
  onComplete,
}) => {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!visible) return;
    const durationMs = prefersReduced ? 650 : 2150;
    const timer = window.setTimeout(() => {
      onComplete();
    }, durationMs);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        window.clearTimeout(timer);
        onComplete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [visible, prefersReduced, onComplete]);

  const title = (workspaceName || 'LifeOS').trim() || 'LifeOS';
  const letters = Array.from(title);
  const firstName = userDisplayName?.trim().split(/\s+/)[0] ?? '';
  const greeting = getGreeting(new Date().getHours());
  const welcomeLine = firstName ? `${greeting}, ${firstName}` : `${greeting}`;
  const statusLine =
    syncStatus === 'synced'
      ? 'Workspace synced · Entering dashboard'
      : 'Preparing your workspace';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="login-transition-overlay"
          role="status"
          aria-live="polite"
          aria-label={`Signing into ${title}`}
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center px-6 overflow-hidden select-none"
          style={{
            backgroundColor: 'var(--los-bg)',
            color: 'var(--los-text)',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={
            prefersReduced
              ? { opacity: 0, transition: { duration: 0.25 } }
              : {
                  opacity: 0,
                  scale: 1.025,
                  transition: { duration: 0.45, ease: EASE_OUT_EXPO },
                }
          }
          transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
        >
          {/* Subtle theme-adaptive ambient radial bloom */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 46%, color-mix(in srgb, var(--los-accent) 13%, transparent) 0%, transparent 56%)',
            }}
            initial={prefersReduced ? { opacity: 0.8 } : { opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: EASE_OUT_EXPO }}
          />

          <div className="relative z-10 flex flex-col items-center text-center max-w-md">
            {/* Stage 1: Animated Logo Emblem + Drawn SVG Perimeter Ring */}
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg
                width="112"
                height="112"
                viewBox="0 0 112 112"
                fill="none"
                className="absolute inset-0"
                aria-hidden="true"
              >
                <circle
                  cx="56"
                  cy="56"
                  r="50"
                  stroke="var(--los-border)"
                  strokeWidth="1"
                  opacity="0.7"
                />
                <motion.circle
                  cx="56"
                  cy="56"
                  r="50"
                  stroke="var(--los-accent)"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  style={{ rotate: -90, transformOrigin: '56px 56px' }}
                  initial={prefersReduced ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.2 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.95, ease: EASE_OUT_EXPO }}
                />
              </svg>

              <motion.div
                className="w-20 h-20 flex items-center justify-center border"
                style={{
                  backgroundColor: 'var(--los-surface)',
                  borderColor: 'var(--los-border)',
                  borderRadius: 'var(--los-radius)',
                }}
                initial={
                  prefersReduced
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.72, rotate: -10, y: 8 }
                }
                animate={{ opacity: 1, scale: 1, rotate: 0, y: 0 }}
                transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
              >
                <ThemeLogo presetId={presetId} animationsEnabled={!prefersReduced} size={46} />
              </motion.div>
            </div>

            {/* Stage 2: Kinetic Masked Wordmark Character Reveal */}
            <div className="mt-7 overflow-hidden">
              <h1
                className="text-3xl sm:text-4xl font-display font-semibold tracking-tight flex items-center justify-center"
                style={{ color: 'var(--los-text)' }}
              >
                {letters.map((char, idx) => (
                  <motion.span
                    key={`${char}-${idx}`}
                    className="inline-block"
                    initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: '105%' }}
                    animate={{ opacity: 1, y: '0%' }}
                    transition={{
                      duration: prefersReduced ? 0.2 : 0.52,
                      delay: prefersReduced ? 0.05 : 0.32 + idx * 0.045,
                      ease: EASE_OUT_EXPO,
                    }}
                  >
                    {char === ' ' ? '\u00A0' : char}
                  </motion.span>
                ))}
              </h1>
            </div>

            {/* Drawn Accent Hairline Divider */}
            <motion.div
              aria-hidden="true"
              className="mt-4 h-[1.5px] w-20"
              style={{
                backgroundColor: 'var(--los-accent)',
                transformOrigin: 'center',
              }}
              initial={prefersReduced ? { opacity: 0 } : { scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 0.85 }}
              transition={{
                duration: prefersReduced ? 0.2 : 0.55,
                delay: prefersReduced ? 0.08 : 0.58,
                ease: EASE_OUT_EXPO,
              }}
            />

            {/* Stage 3: Welcome Greeting & Subtle Sync Copy */}
            <div className="mt-4 overflow-hidden">
              <motion.p
                className="text-base sm:text-lg font-medium tracking-tight"
                style={{ color: 'var(--los-text)' }}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: prefersReduced ? 0.2 : 0.5,
                  delay: prefersReduced ? 0.1 : 0.72,
                  ease: EASE_OUT_EXPO,
                }}
              >
                {welcomeLine}
              </motion.p>
            </div>

            <motion.p
              className="mt-1.5 text-xs tracking-normal"
              style={{ color: 'var(--los-text-muted)' }}
              initial={{ opacity: 0, y: prefersReduced ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReduced ? 0.2 : 0.45,
                delay: prefersReduced ? 0.12 : 0.92,
                ease: EASE_OUT_EXPO,
              }}
            >
              {statusLine}
            </motion.p>
          </div>

          <motion.button
            type="button"
            onClick={onComplete}
            className="absolute bottom-7 text-xs font-medium transition-opacity hover:opacity-100 cursor-pointer"
            style={{ color: 'var(--los-text-muted)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            transition={{ delay: 0.5, duration: 0.35 }}
          >
            Enter dashboard
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
