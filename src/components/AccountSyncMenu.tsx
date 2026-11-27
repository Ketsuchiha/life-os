import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { Cloud, CloudAlert, CloudCheck, LogOut, RefreshCw } from 'lucide-react';
import type { SyncStatus } from '../hooks/useLifeOSStore';

interface AccountSyncMenuProps {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onRetrySync: () => void;
}

export const AccountSyncMenu: React.FC<AccountSyncMenuProps> = ({
  user,
  authReady,
  isSigningIn,
  syncStatus,
  syncError,
  onSignIn,
  onSignOut,
  onRetrySync,
}) => {
  const [open, setOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!authReady) {
    return (
      <div
        className="h-8 w-8 rounded-full border shrink-0 opacity-40"
        style={{
          borderColor: 'var(--los-border)',
          backgroundColor: 'var(--los-surface-muted)',
        }}
        aria-hidden="true"
      />
    );
  }

  if (!user) {
    return (
      <button
        type="button"
        onClick={onSignIn}
        disabled={isSigningIn}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-85 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        style={{
          backgroundColor: 'var(--los-surface)',
          border: '1px solid var(--los-border)',
          borderRadius: 'var(--los-radius-sm)',
          color: 'var(--los-text)',
        }}
      >
        <Cloud className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--los-accent)' }} aria-hidden="true" />
        <span>{isSigningIn ? 'Signing in…' : 'Sign in'}</span>
      </button>
    );
  }

  const initial = (user.displayName || user.email || 'U').charAt(0).toUpperCase();
  const statusLabel =
    syncStatus === 'syncing'
      ? 'Syncing changes…'
      : syncStatus === 'error'
        ? 'Sync paused'
        : 'Synced to Firebase';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account menu for ${user.displayName || user.email || 'signed-in user'}`}
        className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
        style={{
          backgroundColor: 'var(--los-surface)',
          border: '1px solid var(--los-border)',
          borderRadius: 'var(--los-radius-sm)',
          color: 'var(--los-text)',
        }}
      >
        {user.photoURL && !avatarFailed ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'Account avatar'}
            referrerPolicy="no-referrer"
            onError={() => setAvatarFailed(true)}
            className="w-5 h-5 rounded-full object-cover shrink-0"
          />
        ) : (
          <span
            className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold shrink-0"
            style={{
              backgroundColor: 'var(--los-accent)',
              color: 'var(--los-accent-fg)',
            }}
          >
            {initial}
          </span>
        )}
        {syncStatus === 'error' ? (
          <CloudAlert className="w-3.5 h-3.5 shrink-0 text-amber-500" aria-hidden="true" />
        ) : syncStatus === 'syncing' ? (
          <RefreshCw
            className="w-3.5 h-3.5 shrink-0 animate-spin"
            style={{ color: 'var(--los-accent)' }}
            aria-hidden="true"
          />
        ) : (
          <CloudCheck className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--los-accent)' }} aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-68 p-3.5 z-50 border"
          style={{
            backgroundColor: 'var(--los-surface)',
            borderColor: 'var(--los-border)',
            borderRadius: 'var(--los-radius)',
            boxShadow: '0 14px 32px -12px rgba(0, 0, 0, 0.25)',
          }}
        >
          <div className="flex items-center gap-2.5 pb-3 border-b" style={{ borderColor: 'var(--los-border)' }}>
            {user.photoURL && !avatarFailed ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Account avatar'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-9 h-9 rounded-full object-cover shrink-0"
              />
            ) : (
              <span
                className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold shrink-0"
                style={{
                  backgroundColor: 'var(--los-accent)',
                  color: 'var(--los-accent-fg)',
                }}
              >
                {initial}
              </span>
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate" style={{ color: 'var(--los-text)' }}>
                {user.displayName || 'Google Account'}
              </div>
              {user.email && (
                <div className="text-[11px] truncate" style={{ color: 'var(--los-text-muted)' }}>
                  {user.email}
                </div>
              )}
            </div>
          </div>

          <div className="py-2.5 space-y-2 border-b" style={{ borderColor: 'var(--los-border)' }}>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span style={{ color: 'var(--los-text-muted)' }}>Cloud backup</span>
              <span
                className="font-medium"
                style={{ color: syncStatus === 'error' ? '#d97706' : 'var(--los-text)' }}
              >
                {statusLabel}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--los-text-muted)' }}>
              {syncError ||
                'Notes, goals, schedules, budget, tasks, habits, and theme settings save automatically across reloads.'}
            </p>
            {syncStatus === 'error' && (
              <button
                type="button"
                onClick={() => {
                  onRetrySync();
                  setOpen(false);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline underline-offset-4 cursor-pointer"
                style={{ color: 'var(--los-accent)' }}
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                <span>Retry sync now</span>
              </button>
            )}
          </div>

          <div className="pt-2">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer hover:opacity-80"
              style={{
                borderRadius: 'var(--los-radius-sm)',
                color: 'var(--los-text)',
                backgroundColor: 'var(--los-surface-muted)',
              }}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--los-text-muted)' }} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
