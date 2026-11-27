import type { CoverAssetId, ThemePresetId, ThemeSettings, WidgetType } from '../types/lifeos';

export interface ThemePresetDefinition {
  id: ThemePresetId;
  name: string;
  tagline: string;
  settings: Omit<ThemeSettings, 'workspaceName' | 'userName'>;
}

export const COVER_ASSETS: Record<
  CoverAssetId,
  {
    id: CoverAssetId;
    label: string;
    src?: string;
    fallbackGradient: string;
    alt: string;
  }
> = {
  minimal: {
    id: 'minimal',
    label: 'Minimal Travertine',
    src: '/src/assets/images/cover_minimal_studio_1795149360357.jpg',
    fallbackGradient: 'linear-gradient(135deg, #EAE5DC 0%, #D9D2C5 55%, #C8BFB0 100%)',
    alt: 'Sunlit pale travertine architectural interior with ceramic vase and soft afternoon shadows',
  },
  cozy: {
    id: 'cozy',
    label: 'Cozy Study Desk',
    src: '/src/assets/images/cover_cozy_study_1795149361816.jpg',
    fallbackGradient: 'linear-gradient(135deg, #6E5843 0%, #8C735B 50%, #4A3D31 100%)',
    alt: 'Warm wooden study desk by a sunlit window with tea mug, notebook, brass lamp, and rosemary plant',
  },
  scifi: {
    id: 'scifi',
    label: 'Orbital Horizon',
    src: '/src/assets/images/cover_scifi_orbital_1795149359953.jpg',
    fallbackGradient: 'linear-gradient(135deg, #09121F 0%, #152C47 55%, #0B1726 100%)',
    alt: 'Minimalist orbital observation viewport looking out over a calm planetary horizon in deep space',
  },
  vintage: {
    id: 'vintage',
    label: 'Archival Library',
    src: '/src/assets/images/cover_vintage_library_1795149361262.jpg',
    fallbackGradient: 'linear-gradient(135deg, #543C29 0%, #7C5C42 55%, #3B291C 100%)',
    alt: 'Mid-century walnut writing desk with open cotton-paper journal, brass fountain pen, and library index drawers',
  },
  gradient: {
    id: 'gradient',
    label: 'Tinted Accent Wash',
    fallbackGradient: 'linear-gradient(125deg, var(--los-accent) 0%, color-mix(in srgb, var(--los-accent) 35%, var(--los-surface)) 100%)',
    alt: 'Subtle tinted accent header banner',
  },
  none: {
    id: 'none',
    label: 'No Cover Banner',
    fallbackGradient: 'none',
    alt: 'No cover banner',
  },
};

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: 'editorial',
    name: 'Studio Editorial',
    tagline: 'Crisp alabaster paper and structured clarity',
    settings: {
      presetId: 'editorial',
      isDark: false,
      bg: '#FAF9F7',
      surface: '#FFFFFF',
      surfaceMuted: '#F3F1ED',
      sidebar: '#F4F2EE',
      border: '#E6E2DA',
      text: '#18181B',
      textMuted: '#65625D',
      accent: '#2563EB',
      displayFont: '"Plus Jakarta Sans", system-ui, sans-serif',
      bodyFont: '"DM Sans", system-ui, sans-serif',
      monoFont: '"JetBrains Mono", ui-monospace, monospace',
      fontScale: 'default',
      radius: 10,
      surfaceStyle: 'bordered',
      density: 'balanced',
      canvasTexture: 'none',
      coverId: 'minimal',
      showCover: true,
      animationsEnabled: true,
    },
  },
  {
    id: 'cozy',
    name: 'Cozy Study',
    tagline: 'Warm linen tones, botanical sage, and soft serif prose',
    settings: {
      presetId: 'cozy',
      isDark: false,
      bg: '#F3EDE2',
      surface: '#FBF8F2',
      surfaceMuted: '#ECE4D6',
      sidebar: '#EAE1D2',
      border: '#DDD3C2',
      text: '#2B2118',
      textMuted: '#6D5E4F',
      accent: '#496A48',
      displayFont: '"Fraunces", Georgia, serif',
      bodyFont: '"Lora", Georgia, serif',
      monoFont: '"IBM Plex Mono", ui-monospace, monospace',
      fontScale: 'comfortable',
      radius: 16,
      surfaceStyle: 'elevated',
      density: 'airy',
      canvasTexture: 'dots',
      coverId: 'cozy',
      showCover: true,
      animationsEnabled: true,
    },
  },
  {
    id: 'scifi',
    name: 'Orbital Deck',
    tagline: 'Deep atmospheric slate with crisp technical geometry',
    settings: {
      presetId: 'scifi',
      isDark: true,
      bg: '#090E17',
      surface: '#111826',
      surfaceMuted: '#182235',
      sidebar: '#0D1320',
      border: '#24324A',
      text: '#E9F0F8',
      textMuted: '#92A4BE',
      accent: '#38BDF8',
      displayFont: '"Bricolage Grotesque", system-ui, sans-serif',
      bodyFont: '"Plus Jakarta Sans", system-ui, sans-serif',
      monoFont: '"JetBrains Mono", ui-monospace, monospace',
      fontScale: 'default',
      radius: 4,
      surfaceStyle: 'bordered',
      density: 'compact',
      canvasTexture: 'grid',
      coverId: 'scifi',
      showCover: true,
      animationsEnabled: true,
    },
  },
  {
    id: 'vintage',
    name: 'Vintage Archivist',
    tagline: 'Mid-century rag paper, ink typography, and oxblood accents',
    settings: {
      presetId: 'vintage',
      isDark: false,
      bg: '#EFE8D8',
      surface: '#F8F3E8',
      surfaceMuted: '#E6DEC9',
      sidebar: '#E8E0CC',
      border: '#CFC4AD',
      text: '#231E18',
      textMuted: '#635848',
      accent: '#9A3412',
      displayFont: '"Playfair Display", Georgia, serif',
      bodyFont: '"Source Serif 4", Georgia, serif',
      monoFont: '"IBM Plex Mono", ui-monospace, monospace',
      fontScale: 'default',
      radius: 2,
      surfaceStyle: 'bordered',
      density: 'balanced',
      canvasTexture: 'paper',
      coverId: 'vintage',
      showCover: true,
      animationsEnabled: true,
    },
  },
  {
    id: 'obsidian',
    name: 'Obsidian Quiet',
    tagline: 'Matte graphite focus workspace with calm emerald accents',
    settings: {
      presetId: 'obsidian',
      isDark: true,
      bg: '#101114',
      surface: '#181A1F',
      surfaceMuted: '#22252C',
      sidebar: '#14161A',
      border: '#2B2F38',
      text: '#F3F4F6',
      textMuted: '#9CA3AF',
      accent: '#10B981',
      displayFont: '"Outfit", system-ui, sans-serif',
      bodyFont: '"Manrope", system-ui, sans-serif',
      monoFont: '"JetBrains Mono", ui-monospace, monospace',
      fontScale: 'default',
      radius: 10,
      surfaceStyle: 'bordered',
      density: 'balanced',
      canvasTexture: 'none',
      coverId: 'gradient',
      showCover: false,
      animationsEnabled: true,
    },
  },
];

export interface ThemeMotionProfile {
  enterOffsetY: number;
  enterOffsetX: number;
  duration: number;
  ease: [number, number, number, number];
  staggerStep: number;
}

export const THEME_MOTION_PROFILES: Record<ThemePresetId, ThemeMotionProfile> = {
  editorial: {
    enterOffsetY: 8,
    enterOffsetX: 0,
    duration: 0.22,
    ease: [0.16, 1, 0.3, 1],
    staggerStep: 0.03,
  },
  cozy: {
    enterOffsetY: 12,
    enterOffsetX: 0,
    duration: 0.32,
    ease: [0.22, 1, 0.36, 1],
    staggerStep: 0.045,
  },
  scifi: {
    enterOffsetY: 0,
    enterOffsetX: -10,
    duration: 0.2,
    ease: [0.19, 1, 0.22, 1],
    staggerStep: 0.025,
  },
  vintage: {
    enterOffsetY: 6,
    enterOffsetX: 0,
    duration: 0.28,
    ease: [0.25, 0.9, 0.3, 1],
    staggerStep: 0.04,
  },
  obsidian: {
    enterOffsetY: 4,
    enterOffsetX: 0,
    duration: 0.24,
    ease: [0.16, 1, 0.3, 1],
    staggerStep: 0.025,
  },
};

export interface SurfacePalette {
  bg: string;
  surface: string;
  surfaceMuted: string;
  sidebar: string;
  border: string;
  text: string;
  textMuted: string;
}

export const PRESET_MODE_PALETTES: Record<ThemePresetId, { light: SurfacePalette; dark: SurfacePalette }> = {
  editorial: {
    light: {
      bg: '#FAF9F7',
      surface: '#FFFFFF',
      surfaceMuted: '#F3F1ED',
      sidebar: '#F4F2EE',
      border: '#E6E2DA',
      text: '#18181B',
      textMuted: '#65625D',
    },
    dark: {
      bg: '#121316',
      surface: '#1A1C20',
      surfaceMuted: '#23262C',
      sidebar: '#15171B',
      border: '#2D313A',
      text: '#F4F4F5',
      textMuted: '#A1A1AA',
    },
  },
  cozy: {
    light: {
      bg: '#F3EDE2',
      surface: '#FBF8F2',
      surfaceMuted: '#ECE4D6',
      sidebar: '#EAE1D2',
      border: '#DDD3C2',
      text: '#2B2118',
      textMuted: '#6D5E4F',
    },
    dark: {
      bg: '#1B1714',
      surface: '#241F1B',
      surfaceMuted: '#2E2823',
      sidebar: '#1F1B17',
      border: '#3C342D',
      text: '#F4EDE4',
      textMuted: '#B8AA9B',
    },
  },
  scifi: {
    light: {
      bg: '#F1F5F9',
      surface: '#FFFFFF',
      surfaceMuted: '#E6EEF6',
      sidebar: '#E9F0F7',
      border: '#CBD5E1',
      text: '#0F172A',
      textMuted: '#475569',
    },
    dark: {
      bg: '#090E17',
      surface: '#111826',
      surfaceMuted: '#182235',
      sidebar: '#0D1320',
      border: '#24324A',
      text: '#E9F0F8',
      textMuted: '#92A4BE',
    },
  },
  vintage: {
    light: {
      bg: '#EFE8D8',
      surface: '#F8F3E8',
      surfaceMuted: '#E6DEC9',
      sidebar: '#E8E0CC',
      border: '#CFC4AD',
      text: '#231E18',
      textMuted: '#635848',
    },
    dark: {
      bg: '#1A1713',
      surface: '#231F1A',
      surfaceMuted: '#2D2821',
      sidebar: '#1E1B16',
      border: '#3F372D',
      text: '#F1EADB',
      textMuted: '#B4A894',
    },
  },
  obsidian: {
    light: {
      bg: '#F7F8FA',
      surface: '#FFFFFF',
      surfaceMuted: '#EEF0F4',
      sidebar: '#F1F3F6',
      border: '#DDE1E8',
      text: '#111318',
      textMuted: '#5B616E',
    },
    dark: {
      bg: '#101114',
      surface: '#181A1F',
      surfaceMuted: '#22252C',
      sidebar: '#14161A',
      border: '#2B2F38',
      text: '#F3F4F6',
      textMuted: '#9CA3AF',
    },
  },
};

export const DISPLAY_FONTS = [
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", system-ui, sans-serif', category: 'Neo-Grotesque' },
  { label: 'Fraunces', value: '"Fraunces", Georgia, serif', category: 'Soft Serif' },
  { label: 'Playfair Display', value: '"Playfair Display", Georgia, serif', category: 'Archival Serif' },
  { label: 'Bricolage Grotesque', value: '"Bricolage Grotesque", system-ui, sans-serif', category: 'Geometric Display' },
  { label: 'Outfit', value: '"Outfit", system-ui, sans-serif', category: 'Clean Sans' },
  { label: 'Cormorant Garamond', value: '"Cormorant Garamond", Georgia, serif', category: 'Editorial Serif' },
];

export const BODY_FONTS = [
  { label: 'DM Sans', value: '"DM Sans", system-ui, sans-serif', category: 'Clean Sans' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", system-ui, sans-serif', category: 'Structured Sans' },
  { label: 'Manrope', value: '"Manrope", system-ui, sans-serif', category: 'Modern Sans' },
  { label: 'Public Sans', value: '"Public Sans", system-ui, sans-serif', category: 'Neutral Sans' },
  { label: 'Lora', value: '"Lora", Georgia, serif', category: 'Book Serif' },
  { label: 'Source Serif 4', value: '"Source Serif 4", Georgia, serif', category: 'Editorial Serif' },
];

export const MONO_FONTS = [
  { label: 'JetBrains Mono', value: '"JetBrains Mono", ui-monospace, monospace' },
  { label: 'IBM Plex Mono', value: '"IBM Plex Mono", ui-monospace, monospace' },
  { label: 'Space Mono', value: '"Space Mono", ui-monospace, monospace' },
];

export const ACCENT_SWATCHES = [
  { name: 'Cobalt', hex: '#2563EB' },
  { name: 'Forest Sage', hex: '#496A48' },
  { name: 'Ice Sky', hex: '#38BDF8' },
  { name: 'Oxblood', hex: '#9A3412' },
  { name: 'Emerald', hex: '#10B981' },
  { name: 'Warm Amber', hex: '#D97706' },
  { name: 'Deep Plum', hex: '#7E22CE' },
  { name: 'Slate Ink', hex: '#334155' },
  { name: 'Rosewood', hex: '#BE123C' },
  { name: 'Teal', hex: '#0F766E' },
];

export interface WidgetCatalogItem {
  type: WidgetType;
  defaultTitle: string;
  description: string;
  defaultSpan: 1 | 2;
}

export const WIDGET_CATALOG: WidgetCatalogItem[] = [
  {
    type: 'tasks',
    defaultTitle: 'Daily Priorities',
    description: 'Actionable checklist synced with your full Tasks & Projects workspace.',
    defaultSpan: 1,
  },
  {
    type: 'habits',
    defaultTitle: 'Habit Matrix',
    description: 'Interactive 7-day habit grid with real streak calculations.',
    defaultSpan: 1,
  },
  {
    type: 'schedule',
    defaultTitle: 'Today’s Time Blocks',
    description: 'Structured daily agenda to map deep work, meetings, and rest.',
    defaultSpan: 1,
  },
  {
    type: 'focus',
    defaultTitle: 'Focus Timer',
    description: 'Distraction-free Pomodoro timer linked to your active task.',
    defaultSpan: 1,
  },
  {
    type: 'notes',
    defaultTitle: 'Quick Scratchpad',
    description: 'Notion-style live note block with editable text and inline checklist.',
    defaultSpan: 2,
  },
  {
    type: 'budget',
    defaultTitle: 'Monthly Budget',
    description: 'Personal spending snapshot, remaining runway, and quick expense log.',
    defaultSpan: 1,
  },
  {
    type: 'reading',
    defaultTitle: 'Reading & Learning Shelf',
    description: 'Track pages and chapters across books, courses, and essays.',
    defaultSpan: 1,
  },
  {
    type: 'mood',
    defaultTitle: 'Daily Check-In',
    description: 'Log your daily mood and a brief reflection across the week.',
    defaultSpan: 1,
  },
  {
    type: 'clock',
    defaultTitle: 'Clock & Milestone Countdown',
    description: 'Live tabular clock paired with an editable personal countdown.',
    defaultSpan: 1,
  },
  {
    type: 'quote',
    defaultTitle: 'Daily Quote',
    description: 'Fetches a fresh motivational quote from a public API with one-click refresh and copy.',
    defaultSpan: 2,
  },
  {
    type: 'goals',
    defaultTitle: 'Goals & Milestones',
    description: 'Track multi-step personal goals with expandable milestone checklists and progress bars.',
    defaultSpan: 1,
  },
  {
    type: 'weather',
    defaultTitle: 'Weather',
    description: 'Current temperature, condition icon, and 3-day forecast for your browser location.',
    defaultSpan: 1,
  },
];

export function getReadableForeground(hexColor: string): string {
  const clean = hexColor.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.42 ? '#111318' : '#FFFFFF';
}
