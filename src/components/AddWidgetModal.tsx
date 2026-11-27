import React from 'react';
import { Check, Plus, X } from 'lucide-react';
import { WIDGET_CATALOG } from '../data/themes';
import type { WidgetInstance, WidgetType } from '../types/lifeos';

interface AddWidgetModalProps {
  open: boolean;
  widgets: WidgetInstance[];
  onClose: () => void;
  onToggleWidget: (type: WidgetType) => void;
}

export function AddWidgetModal({ open, widgets, onClose, onToggleWidget }: AddWidgetModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="widget-library-title"
      onClick={onClose}
    >
      <div
        className="los-card w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 flex items-center justify-between gap-4 border-b"
          style={{ borderColor: 'var(--los-border)' }}
        >
          <div>
            <h2
              id="widget-library-title"
              className="text-lg font-display font-semibold"
              style={{ color: 'var(--los-text)' }}
            >
              Workspace Widgets
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--los-text-muted)' }}>
              Add or remove modular Notion-style blocks on your Today canvas.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close widget library"
            className="p-2 rounded transition-colors cursor-pointer"
            style={{ color: 'var(--los-text-muted)' }}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {WIDGET_CATALOG.map((item) => {
            const active = widgets.some((w) => w.type === item.type && w.visible);
            return (
              <button
                key={item.type}
                type="button"
                onClick={() => onToggleWidget(item.type)}
                className="p-4 text-left flex items-start justify-between gap-3 transition-colors cursor-pointer"
                style={{
                  borderRadius: 'var(--los-radius-sm)',
                  border: active ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                  backgroundColor: active ? 'var(--los-accent-soft)' : 'var(--los-surface)',
                }}
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold" style={{ color: 'var(--los-text)' }}>
                    {item.defaultTitle}
                  </div>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--los-text-muted)' }}>
                    {item.description}
                  </p>
                </div>

                <span
                  className="mt-0.5 w-6 h-6 flex items-center justify-center shrink-0 transition-colors"
                  style={{
                    borderRadius: 'var(--los-radius-sm)',
                    backgroundColor: active ? 'var(--los-accent)' : 'var(--los-surface-muted)',
                    color: active ? 'var(--los-accent-fg)' : 'var(--los-text)',
                  }}
                >
                  {active ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Plus className="w-3.5 h-3.5" aria-hidden="true" />}
                </span>
              </button>
            );
          })}
        </div>

        <div
          className="px-6 py-3.5 flex items-center justify-between border-t"
          style={{ borderColor: 'var(--los-border)', backgroundColor: 'var(--los-surface-muted)' }}
        >
          <span className="text-xs font-mono-tabular" style={{ color: 'var(--los-text-muted)' }}>
            {widgets.filter((w) => w.visible).length} of {WIDGET_CATALOG.length} blocks active
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--los-accent)',
              color: 'var(--los-accent-fg)',
              borderRadius: 'var(--los-radius-sm)',
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
