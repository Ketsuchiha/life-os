import React, { useRef, useState } from 'react';
import { Check, Download, Moon, RotateCcw, Sun, Upload, X } from 'lucide-react';
import {
  ACCENT_SWATCHES,
  BODY_FONTS,
  COVER_ASSETS,
  DISPLAY_FONTS,
  MONO_FONTS,
  THEME_PRESETS,
} from '../data/themes';
import { ThemeLogo } from './ThemeLogo';
import type {
  CanvasTexture,
  CoverAssetId,
  DensityMode,
  FontScale,
  SurfaceStyle,
  ThemePresetId,
  ThemeSettings,
} from '../types/lifeos';

interface CustomizerDrawerProps {
  open: boolean;
  theme: ThemeSettings;
  onClose: () => void;
  onApplyPreset: (presetId: ThemePresetId) => void;
  onUpdateTheme: (patch: Partial<ThemeSettings>) => void;
  onToggleDarkMode: (nextDark?: boolean) => void;
  onExportJSON: () => string;
  onImportJSON: (json: string) => boolean;
  onResetAll: () => void;
}

export function CustomizerDrawer({
  open,
  theme,
  onClose,
  onApplyPreset,
  onUpdateTheme,
  onToggleDarkMode,
  onExportJSON,
  onImportJSON,
  onResetAll,
}: CustomizerDrawerProps) {
  const [activeTab, setActiveTab] = useState<'themes' | 'typography' | 'layout'>('themes');
  const [confirmReset, setConfirmReset] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleExport = () => {
    const json = onExportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lifeos-workspace-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportJSON(String(reader.result ?? ''));
      setImportFeedback(ok ? 'Workspace configuration imported.' : 'Invalid configuration JSON file.');
      window.setTimeout(() => setImportFeedback(null), 3000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customizer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full flex flex-col border-l overflow-hidden"
        style={{
          backgroundColor: 'var(--los-surface)',
          borderColor: 'var(--los-border)',
          color: 'var(--los-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 flex items-center justify-between gap-4 border-b"
          style={{ borderColor: 'var(--los-border)' }}
        >
          <div>
            <h2 id="customizer-title" className="text-lg font-display font-semibold">
              Customize Workspace
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--los-text-muted)' }}>
              Live theme presets, colors, fonts, and layout geometry.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization studio"
            className="p-2 rounded transition-colors cursor-pointer"
            style={{ color: 'var(--los-text-muted)' }}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 pt-3 pb-2 border-b" style={{ borderColor: 'var(--los-border)' }}>
          <div
            className="grid grid-cols-3 p-0.5"
            style={{ backgroundColor: 'var(--los-surface-muted)', borderRadius: 'var(--los-radius-sm)' }}
            role="tablist"
            aria-label="Customization sections"
          >
            {(
              [
                { id: 'themes', label: 'Themes & Color' },
                { id: 'typography', label: 'Typography' },
                { id: 'layout', label: 'UI & Cover' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className="py-1.5 px-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                  style={{
                    borderRadius: 'calc(var(--los-radius-sm) - 2px)',
                    backgroundColor: active ? 'var(--los-surface)' : 'transparent',
                    color: active ? 'var(--los-text)' : 'var(--los-text-muted)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {activeTab === 'themes' && (
            <>
              <section
                className="flex items-center justify-between gap-4 p-3.5 border"
                style={{
                  borderRadius: 'var(--los-radius-sm)',
                  borderColor: 'var(--los-border)',
                  backgroundColor: 'var(--los-surface-muted)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-8 h-8 flex items-center justify-center shrink-0"
                    style={{
                      borderRadius: 'var(--los-radius-sm)',
                      backgroundColor: 'var(--los-surface)',
                      border: '1px solid var(--los-border)',
                      color: 'var(--los-accent)',
                    }}
                    aria-hidden="true"
                  >
                    {theme.isDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold" style={{ color: 'var(--los-text)' }}>
                      Dark Mode
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--los-text-muted)' }}>
                      {theme.isDark ? 'Dark surfaces active' : 'Light surfaces active'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={theme.isDark}
                  aria-label="Toggle Dark Mode"
                  onClick={() => onToggleDarkMode(!theme.isDark)}
                  className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer"
                  style={{
                    backgroundColor: theme.isDark ? 'var(--los-accent)' : 'var(--los-border)',
                  }}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
                      theme.isDark ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                  Curated Themes
                </h3>
                <div className="space-y-2">
                  {THEME_PRESETS.map((preset) => {
                    const active = theme.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onApplyPreset(preset.id)}
                        className="w-full p-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                        style={{
                          borderRadius: 'var(--los-radius-sm)',
                          border: active ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                          backgroundColor: active ? 'var(--los-accent-soft)' : 'transparent',
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ThemeLogo
                            presetId={preset.id}
                            animationsEnabled={theme.animationsEnabled && active}
                            size={24}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold" style={{ color: 'var(--los-text)' }}>
                              {preset.name}
                            </div>
                            <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--los-text-muted)' }}>
                              {preset.tagline}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                          <span
                            className="w-4 h-4 rounded-full border"
                            style={{ backgroundColor: preset.settings.bg, borderColor: preset.settings.border }}
                          />
                          <span
                            className="w-4 h-4 rounded-full border"
                            style={{ backgroundColor: preset.settings.surface, borderColor: preset.settings.border }}
                          />
                          <span
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: preset.settings.accent }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--los-border)' }}>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                    Accent Color
                  </h3>
                  <span className="text-xs font-mono-tabular" style={{ color: 'var(--los-text-muted)' }}>
                    {theme.accent.toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {ACCENT_SWATCHES.map((swatch) => {
                    const selected = theme.accent.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        onClick={() => onUpdateTheme({ accent: swatch.hex })}
                        title={swatch.name}
                        aria-label={`Set accent color to ${swatch.name}`}
                        className="h-9 flex items-center justify-center transition-transform hover:scale-[1.03] cursor-pointer"
                        style={{
                          backgroundColor: swatch.hex,
                          borderRadius: 'var(--los-radius-sm)',
                          color: '#FFFFFF',
                        }}
                      >
                        {selected && <Check className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2.5 pt-2">
                  <label className="flex flex-col gap-1 text-xs" style={{ color: 'var(--los-text-muted)' }}>
                    <span>Custom accent</span>
                    <div className="flex items-center gap-2 los-input px-2 py-1.5">
                      <input
                        type="color"
                        value={theme.accent}
                        onChange={(e) => onUpdateTheme({ accent: e.target.value })}
                        className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                      />
                      <span className="font-mono-tabular text-[11px] truncate">{theme.accent}</span>
                    </div>
                  </label>

                  <label className="flex flex-col gap-1 text-xs" style={{ color: 'var(--los-text-muted)' }}>
                    <span>Canvas</span>
                    <div className="flex items-center gap-2 los-input px-2 py-1.5">
                      <input
                        type="color"
                        value={theme.bg}
                        onChange={(e) => onUpdateTheme({ bg: e.target.value })}
                        className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                      />
                      <span className="font-mono-tabular text-[11px] truncate">{theme.bg}</span>
                    </div>
                  </label>

                  <label className="flex flex-col gap-1 text-xs" style={{ color: 'var(--los-text-muted)' }}>
                    <span>Surface</span>
                    <div className="flex items-center gap-2 los-input px-2 py-1.5">
                      <input
                        type="color"
                        value={theme.surface}
                        onChange={(e) => onUpdateTheme({ surface: e.target.value })}
                        className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                      />
                      <span className="font-mono-tabular text-[11px] truncate">{theme.surface}</span>
                    </div>
                  </label>
                </div>
              </section>
            </>
          )}

          {activeTab === 'typography' && (
            <>
              <section className="space-y-3">
                <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                  Display & Headings Font
                </h3>
                <div className="grid grid-cols-1 gap-2">
                  {DISPLAY_FONTS.map((font) => {
                    const active = theme.displayFont === font.value;
                    return (
                      <button
                        key={font.label}
                        type="button"
                        onClick={() => onUpdateTheme({ displayFont: font.value })}
                        className="px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                        style={{
                          borderRadius: 'var(--los-radius-sm)',
                          border: active ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                          backgroundColor: active ? 'var(--los-accent-soft)' : 'transparent',
                        }}
                      >
                        <span className="text-base font-semibold" style={{ fontFamily: font.value }}>
                          {font.label}
                        </span>
                        <span className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                          {font.category}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--los-border)' }}>
                <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                  Body Prose Font
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {BODY_FONTS.map((font) => {
                    const active = theme.bodyFont === font.value;
                    return (
                      <button
                        key={font.label}
                        type="button"
                        onClick={() => onUpdateTheme({ bodyFont: font.value })}
                        className="px-3 py-2 text-left transition-colors cursor-pointer"
                        style={{
                          borderRadius: 'var(--los-radius-sm)',
                          border: active ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                          backgroundColor: active ? 'var(--los-accent-soft)' : 'transparent',
                        }}
                      >
                        <div className="text-sm font-medium" style={{ fontFamily: font.value }}>
                          {font.label}
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--los-text-muted)' }}>
                          {font.category}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--los-border)' }}>
                <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                  Numbers & Monospace Font
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {MONO_FONTS.map((font) => {
                    const active = theme.monoFont === font.value;
                    return (
                      <button
                        key={font.label}
                        type="button"
                        onClick={() => onUpdateTheme({ monoFont: font.value })}
                        className="px-2.5 py-2 text-center text-xs font-medium transition-colors cursor-pointer"
                        style={{
                          fontFamily: font.value,
                          borderRadius: 'var(--los-radius-sm)',
                          border: active ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                          backgroundColor: active ? 'var(--los-accent-soft)' : 'transparent',
                        }}
                      >
                        {font.label.replace(' Mono', '')}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2.5 pt-4 border-t" style={{ borderColor: 'var(--los-border)' }}>
                <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                  Text Scale
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {(['compact', 'default', 'comfortable'] as FontScale[]).map((scale) => {
                    const active = theme.fontScale === scale;
                    return (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => onUpdateTheme({ fontScale: scale })}
                        className="py-2 text-xs font-medium capitalize transition-colors cursor-pointer"
                        style={{
                          borderRadius: 'var(--los-radius-sm)',
                          border: active ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                          backgroundColor: active ? 'var(--los-accent-soft)' : 'transparent',
                        }}
                      >
                        {scale}
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {activeTab === 'layout' && (
            <>
              <section className="space-y-3">
                <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                  Personal Identity
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 text-xs" style={{ color: 'var(--los-text-muted)' }}>
                    <span>Workspace title</span>
                    <input
                      type="text"
                      value={theme.workspaceName}
                      onChange={(e) => onUpdateTheme({ workspaceName: e.target.value })}
                      className="los-input px-2.5 py-1.5 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs" style={{ color: 'var(--los-text-muted)' }}>
                    <span>Your name</span>
                    <input
                      type="text"
                      value={theme.userName}
                      onChange={(e) => onUpdateTheme({ userName: e.target.value })}
                      className="los-input px-2.5 py-1.5 text-sm"
                    />
                  </label>
                </div>
              </section>

              <section className="flex items-center justify-between gap-4 pt-4 border-t" style={{ borderColor: 'var(--los-border)' }}>
                <div className="min-w-0">
                  <div className="text-xs font-semibold" style={{ color: 'var(--los-text)' }}>
                    Theme Animations & Ambience
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--los-text-muted)' }}>
                    Animated theme logos, smooth transitions, and subtle backdrop motion.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={theme.animationsEnabled}
                  aria-label="Toggle theme animations and ambience"
                  onClick={() => onUpdateTheme({ animationsEnabled: !theme.animationsEnabled })}
                  className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer"
                  style={{
                    backgroundColor: theme.animationsEnabled ? 'var(--los-accent)' : 'var(--los-border)',
                  }}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
                      theme.animationsEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </section>

              <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--los-border)' }}>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                    Corner Radius
                  </h3>
                  <span className="text-xs font-mono-tabular" style={{ color: 'var(--los-text-muted)' }}>
                    {theme.radius}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={2}
                  value={theme.radius}
                  onChange={(e) => onUpdateTheme({ radius: Number(e.target.value) })}
                  aria-label="Corner radius in pixels"
                  className="w-full accent-[var(--los-accent)] cursor-pointer"
                />
                <div className="flex justify-between text-[11px]" style={{ color: 'var(--los-text-muted)' }}>
                  <span>Sharp (0px)</span>
                  <span>Subtle (8px)</span>
                  <span>Soft (20px)</span>
                </div>
              </section>

              <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--los-border)' }}>
                <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                  Widget Surface Style
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'bordered', label: 'Hairline' },
                      { id: 'elevated', label: 'Elevated' },
                      { id: 'flat', label: 'Flat Tint' },
                    ] as { id: SurfaceStyle; label: string }[]
                  ).map((opt) => {
                    const active = theme.surfaceStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateTheme({ surfaceStyle: opt.id })}
                        className="py-2 text-xs font-medium transition-colors cursor-pointer"
                        style={{
                          borderRadius: 'var(--los-radius-sm)',
                          border: active ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                          backgroundColor: active ? 'var(--los-accent-soft)' : 'transparent',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--los-border)' }}>
                <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                  Spacing Density
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {(['compact', 'balanced', 'airy'] as DensityMode[]).map((d) => {
                    const active = theme.density === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => onUpdateTheme({ density: d })}
                        className="py-2 text-xs font-medium capitalize transition-colors cursor-pointer"
                        style={{
                          borderRadius: 'var(--los-radius-sm)',
                          border: active ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                          backgroundColor: active ? 'var(--los-accent-soft)' : 'transparent',
                        }}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--los-border)' }}>
                <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                  Canvas Texture
                </h3>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'none', label: 'Plain' },
                      { id: 'dots', label: 'Dot Grid' },
                      { id: 'grid', label: 'Blueprint' },
                      { id: 'paper', label: 'Ruled' },
                    ] as { id: CanvasTexture; label: string }[]
                  ).map((tex) => {
                    const active = theme.canvasTexture === tex.id;
                    return (
                      <button
                        key={tex.id}
                        type="button"
                        onClick={() => onUpdateTheme({ canvasTexture: tex.id })}
                        className="py-2 text-xs font-medium transition-colors cursor-pointer"
                        style={{
                          borderRadius: 'var(--los-radius-sm)',
                          border: active ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                          backgroundColor: active ? 'var(--los-accent-soft)' : 'transparent',
                        }}
                      >
                        {tex.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--los-border)' }}>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold" style={{ color: 'var(--los-text-muted)' }}>
                    Header Cover Art
                  </h3>
                  <button
                    type="button"
                    onClick={() => onUpdateTheme({ showCover: !theme.showCover })}
                    className="text-xs font-medium hover:underline underline-offset-4 cursor-pointer"
                    style={{ color: 'var(--los-accent)' }}
                  >
                    {theme.showCover ? 'Hide cover' : 'Show cover'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {(['minimal', 'cozy', 'scifi', 'vintage', 'gradient', 'none'] as CoverAssetId[]).map((cid) => {
                    const asset = COVER_ASSETS[cid];
                    const selected = theme.coverId === cid && (cid === 'none' ? !theme.showCover : theme.showCover);
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() =>
                          onUpdateTheme({
                            coverId: cid,
                            showCover: cid !== 'none',
                          })
                        }
                        className="overflow-hidden text-left transition-all cursor-pointer"
                        style={{
                          borderRadius: 'var(--los-radius-sm)',
                          border: selected ? '2px solid var(--los-accent)' : '1px solid var(--los-border)',
                        }}
                      >
                        <div
                          className="h-14 w-full relative overflow-hidden"
                          style={{
                            background: cid === 'none' ? 'var(--los-surface-muted)' : asset.fallbackGradient,
                          }}
                        >
                          {asset.src && (
                            <img
                              src={asset.src}
                              alt={asset.alt}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="px-2.5 py-1.5 text-xs font-medium truncate">{asset.label}</div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>

        <div
          className="px-6 py-4 border-t space-y-2.5"
          style={{ borderColor: 'var(--los-border)', backgroundColor: 'var(--los-surface-muted)' }}
        >
          {importFeedback && (
            <div className="text-xs font-medium" style={{ color: 'var(--los-accent)' }}>
              {importFeedback}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--los-surface)',
                  border: '1px solid var(--los-border)',
                  borderRadius: 'var(--los-radius-sm)',
                }}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--los-surface)',
                  border: '1px solid var(--los-border)',
                  borderRadius: 'var(--los-radius-sm)',
                }}
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Import</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            {confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                  }}
                  className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-1.5 text-xs cursor-pointer"
                  style={{ color: 'var(--los-text-muted)' }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1 text-xs font-medium hover:underline underline-offset-4 cursor-pointer"
                style={{ color: 'var(--los-text-muted)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
