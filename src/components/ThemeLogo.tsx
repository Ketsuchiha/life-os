import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { ThemePresetId } from '../types/lifeos';

interface ThemeLogoProps {
  presetId: ThemePresetId;
  animationsEnabled?: boolean;
  size?: number;
}

export function ThemeLogo({ presetId, animationsEnabled = true, size = 26 }: ThemeLogoProps) {
  const prefersReduced = useReducedMotion();
  const animate = animationsEnabled && !prefersReduced;

  return (
    <span
      className="inline-flex items-center justify-center shrink-0 select-none"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <AnimatePresence mode="wait" initial={false}>
        {presetId === 'editorial' && (
          <motion.svg
            key="editorial"
            width={size}
            height={size}
            viewBox="0 0 28 28"
            fill="none"
            initial={animate ? { opacity: 0, scale: 0.85, rotate: -6 } : false}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={animate ? { opacity: 0, scale: 0.85 } : undefined}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            <rect
              x="3"
              y="3"
              width="22"
              height="22"
              rx="4"
              stroke="var(--los-text)"
              strokeWidth="1.75"
            />
            <line x1="14" y1="3" x2="14" y2="25" stroke="var(--los-border)" strokeWidth="1.25" />
            <line x1="3" y1="14" x2="25" y2="14" stroke="var(--los-border)" strokeWidth="1.25" />
            <motion.rect
              x="7"
              y="7"
              width="7"
              height="7"
              rx="1.5"
              fill="var(--los-accent)"
              animate={animate ? { x: [7, 14, 14, 7, 7], y: [7, 7, 14, 14, 7] } : undefined}
              transition={
                animate
                  ? { duration: 10, repeat: Infinity, ease: [0.22, 1, 0.36, 1], times: [0, 0.25, 0.5, 0.75, 1] }
                  : undefined
              }
            />
          </motion.svg>
        )}

        {presetId === 'cozy' && (
          <motion.svg
            key="cozy"
            width={size}
            height={size}
            viewBox="0 0 28 28"
            fill="none"
            initial={animate ? { opacity: 0, y: 3, scale: 0.9 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={animate ? { opacity: 0, y: -3 } : undefined}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}
          >
            {/* Warm botanical leaf & gentle steam curve */}
            <motion.path
              d="M11 8.5C11 6.8 12.6 6.2 12.6 4.5"
              stroke="var(--los-accent)"
              strokeWidth="1.5"
              strokeLinecap="round"
              animate={animate ? { y: [0, -1.5, 0], opacity: [0.55, 1, 0.55] } : undefined}
              transition={animate ? { duration: 3.4, repeat: Infinity, ease: 'easeInOut' } : undefined}
            />
            <motion.path
              d="M16 9C16 7.4 17.4 6.8 17.4 5.2"
              stroke="var(--los-accent)"
              strokeWidth="1.5"
              strokeLinecap="round"
              animate={animate ? { y: [0, -1.8, 0], opacity: [0.45, 0.95, 0.45] } : undefined}
              transition={animate ? { duration: 4.1, delay: 0.6, repeat: Infinity, ease: 'easeInOut' } : undefined}
            />
            <path
              d="M6.5 12.5H19.5V17.5C19.5 21 16.7 23.5 13 23.5C9.3 23.5 6.5 21 6.5 17.5V12.5Z"
              stroke="var(--los-text)"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M19.5 14H21.2C22.6 14 23.5 14.9 23.5 16.3C23.5 17.7 22.6 18.7 21.2 18.7H19.5"
              stroke="var(--los-text)"
              strokeWidth="1.65"
              strokeLinecap="round"
            />
            <path
              d="M9.8 18C11.4 16.1 14.6 16.1 16.2 18"
              stroke="var(--los-accent)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </motion.svg>
        )}

        {presetId === 'scifi' && (
          <motion.svg
            key="scifi"
            width={size}
            height={size}
            viewBox="0 0 28 28"
            fill="none"
            initial={animate ? { opacity: 0, scale: 0.85 } : false}
            animate={{ opacity: 1, scale: 1 }}
            exit={animate ? { opacity: 0, scale: 0.85 } : undefined}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <circle cx="14" cy="14" r="10.2" stroke="var(--los-border)" strokeWidth="1.35" />
            <circle cx="14" cy="14" r="5.5" stroke="var(--los-text)" strokeWidth="1.5" />
            <circle cx="14" cy="14" r="2.2" fill="var(--los-accent)" />
            <motion.g
              style={{ transformOrigin: '14px 14px' }}
              animate={animate ? { rotate: 360 } : undefined}
              transition={animate ? { duration: 12, repeat: Infinity, ease: 'linear' } : undefined}
            >
              <circle cx="14" cy="3.8" r="2.3" fill="var(--los-accent)" />
              <line x1="14" y1="6.1" x2="14" y2="8.5" stroke="var(--los-accent)" strokeWidth="1.2" opacity="0.65" />
            </motion.g>
          </motion.svg>
        )}

        {presetId === 'vintage' && (
          <motion.svg
            key="vintage"
            width={size}
            height={size}
            viewBox="0 0 28 28"
            fill="none"
            initial={animate ? { opacity: 0, scale: 1.08 } : false}
            animate={{ opacity: 1, scale: 1 }}
            exit={animate ? { opacity: 0, scale: 0.94 } : undefined}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Archival fountain nib & framed diamond seal */}
            <rect
              x="3.5"
              y="3.5"
              width="21"
              height="21"
              rx="1.5"
              stroke="var(--los-text)"
              strokeWidth="1.5"
            />
            <rect
              x="6"
              y="6"
              width="16"
              height="16"
              rx="0.5"
              stroke="var(--los-border)"
              strokeWidth="1"
            />
            <motion.path
              d="M14 7.5L19 15.5L14 20.5L9 15.5L14 7.5Z"
              stroke="var(--los-accent)"
              strokeWidth="1.65"
              strokeLinejoin="round"
              animate={animate ? { scale: [1, 1.04, 1] } : undefined}
              style={{ transformOrigin: '14px 14px' }}
              transition={animate ? { duration: 6, repeat: Infinity, ease: 'easeInOut' } : undefined}
            />
            <line x1="14" y1="7.5" x2="14" y2="14.2" stroke="var(--los-accent)" strokeWidth="1.35" />
            <circle cx="14" cy="15" r="1.4" fill="var(--los-text)" />
          </motion.svg>
        )}

        {presetId === 'obsidian' && (
          <motion.svg
            key="obsidian"
            width={size}
            height={size}
            viewBox="0 0 28 28"
            fill="none"
            initial={animate ? { opacity: 0, y: 2 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={animate ? { opacity: 0, y: -2 } : undefined}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            {/* Minimalist faceted obsidian prism */}
            <polygon
              points="14,3 24,14 14,25 4,14"
              stroke="var(--los-text)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <motion.polygon
              points="14,7.5 19.5,14 14,20.5 8.5,14"
              fill="var(--los-accent)"
              animate={animate ? { opacity: [0.72, 1, 0.72] } : undefined}
              transition={animate ? { duration: 4.8, repeat: Infinity, ease: 'easeInOut' } : undefined}
            />
            <line x1="14" y1="3" x2="14" y2="25" stroke="var(--los-surface)" strokeWidth="1" opacity="0.55" />
          </motion.svg>
        )}
      </AnimatePresence>
    </span>
  );
}
