import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error?.message || 'An unexpected workspace error occurred.';
    let readable = raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        readable = parsed.error;
      }
    } catch {
      // Non-JSON error message
    }

    const lower = readable.toLowerCase();
    const isQuotaError =
      lower.includes('quota exceeded') ||
      lower.includes('resource-exhausted') ||
      lower.includes('resource_exhausted');

    return {
      hasError: true,
      message: isQuotaError
        ? 'Cloud sync daily quota has been reached. Your workspace changes remain saved locally on this device.'
        : readable,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('LifeOS ErrorBoundary caught an error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        className="min-h-screen flex items-center justify-center p-6"
        style={{
          backgroundColor: 'var(--los-bg, #fafaf9)',
          color: 'var(--los-text, #18181b)',
        }}
      >
        <div
          className="w-full max-w-md p-6 border flex flex-col gap-4"
          style={{
            backgroundColor: 'var(--los-surface, #ffffff)',
            borderColor: 'var(--los-border, #e4e4e7)',
            borderRadius: 'var(--los-radius, 12px)',
          }}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="w-5 h-5 shrink-0 mt-0.5"
              style={{ color: 'var(--los-accent, #18181b)' }}
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h1 className="text-base font-display font-semibold">
                {this.state.isQuotaError ? 'Cloud Sync Limit Reached' : 'Workspace Recovery'}
              </h1>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--los-text-muted, #52525b)' }}>
                {this.state.message}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--los-accent, #18181b)',
                color: 'var(--los-accent-fg, #ffffff)',
                borderRadius: 'var(--los-radius-sm, 8px)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reload Workspace</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
