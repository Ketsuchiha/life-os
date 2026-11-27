import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { ThemePresetId } from '../types/lifeos';

interface ThemeAmbienceProps {
  presetId: ThemePresetId;
  animationsEnabled: boolean;
}

export function ThemeAmbience({ presetId, animationsEnabled }: ThemeAmbienceProps) {
  const prefersReduced = useReducedMotion();
  const active = animationsEnabled && !prefersReduced;

  if (!active) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
    >
      {presetId === 'editorial' && (
        <motion.div
          className="absolute -top-32 right-0 w-[620px] h-[420px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, color-mix(in srgb, var(--los-accent) 9%, transparent) 0%, transparent 70%)',
          }}
          animate={{ x: [0, -24, 0], y: [0, 14, 0], opacity: [0.55, 0.85, 0.55] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {presetId === 'cozy' && (
        <>
          <motion.div
            className="absolute -top-24 left-1/4 w-[560px] h-[420px] rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(217, 155, 78, 0.12) 0%, rgba(73, 106, 72, 0.05) 50%, transparent 75%)',
            }}
            animate={{ x: [0, 28, -12, 0], y: [0, 18, 8, 0], opacity: [0.65, 0.9, 0.65] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute bottom-0 right-10 w-[440px] h-[340px] rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, color-mix(in srgb, var(--los-accent) 10%, transparent) 0%, transparent 72%)',
            }}
            animate={{ x: [0, -22, 0], opacity: [0.45, 0.75, 0.45] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          />
        </>
      )}

      {presetId === 'scifi' && (
        <>
          <motion.div
            className="absolute -top-44 left-1/2 -translate-x-1/2 w-[960px] h-[320px] rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(ellipse at center, color-mix(in srgb, var(--los-accent) 15%, transparent) 0%, transparent 70%)',
            }}
            animate={{ scaleX: [1, 1.07, 1], opacity: [0.5, 0.85, 0.5] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute top-16 left-[30%] right-[12%] h-px"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--los-accent) 32%, transparent) 50%, transparent 100%)',
            }}
            animate={{ opacity: [0.15, 0.45, 0.15], x: [-24, 24, -24] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          />
        </>
      )}

      {presetId === 'vintage' && (
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 80% 15%, rgba(154, 52, 18, 0.06) 0%, transparent 55%), radial-gradient(circle at 10% 90%, rgba(120, 88, 52, 0.07) 0%, transparent 50%)',
          }}
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {presetId === 'obsidian' && (
        <motion.div
          className="absolute -top-36 right-1/4 w-[640px] h-[300px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, color-mix(in srgb, var(--los-accent) 12%, transparent) 0%, transparent 72%)',
          }}
          animate={{ x: [0, 26, 0], opacity: [0.45, 0.78, 0.45] }}
          transition={{ duration: 17, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
    </div>
  );
}
