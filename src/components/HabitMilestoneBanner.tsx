import React, { useState } from 'react';
import { Award, Bell, BellOff, SlidersHorizontal, X } from 'lucide-react';
import type { HabitMilestoneAlertsController } from '../hooks/useHabitMilestoneAlerts';
import { formatReadableDate } from '../utils/dates';
import { AVAILABLE_MILESTONES } from '../utils/habitMilestones';

interface HabitMilestoneBannerProps {
  controller: HabitMilestoneAlertsController;
  compact?: boolean;
}

export function HabitMilestoneBanner({ controller, compact = false }: HabitMilestoneBannerProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  const {
    enabledMilestones,
    activeAlerts,
    recentHistory,
    notificationsSupported,
    browserAlertsEnabled,
    notificationDenied,
    toggleMilestoneThreshold,
    toggleBrowserAlerts,
    dismissAlert,
    dismissAllActive,
    clearHistory,
  } = controller;

  const hasActive = activeAlerts.length > 0;

  return (
    <div className="flex flex-col gap-2">
      {hasActive ? (
        <div
          role="status"
          aria-live="polite"
          className="px-3 py-2.5 flex flex-col gap-2 transition-colors"
          style={{
            borderRadius: 'var(--los-radius-sm)',
            backgroundColor: 'color-mix(in srgb, var(--los-accent) 9%, var(--los-surface))',
            border: '1px solid color-mix(in srgb, var(--los-accent) 30%, var(--los-border))',
          }}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2 min-w-0">
              <Award
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: 'var(--los-accent)' }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold leading-snug" style={{ color: 'var(--los-text)' }}>
                  {activeAlerts.length === 1
                    ? `${activeAlerts[0].milestoneDays}-day milestone reached · ${activeAlerts[0].habitName}`
                    : `${activeAlerts.length} habit streak milestones reached`}
                </div>
                {activeAlerts.length === 1 && (
                  <div
                    className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] mt-0.5"
                    style={{ color: 'var(--los-text-muted)' }}
                  >
                    <span className="font-mono-tabular">
                      {activeAlerts[0].currentStreak}d streak
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {activeAlerts[0].consistencyRate30d}% 4-wk rate
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {activeAlerts[0].totalLoggedDays} days logged
                    </span>
                    {activeAlerts[0].nextMilestone && activeAlerts[0].daysToNext !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {activeAlerts[0].daysToNext}d to {activeAlerts[0].nextMilestone}d milestone
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {notificationsSupported && (
                <button
                  type="button"
                  onClick={() => void toggleBrowserAlerts()}
                  title={
                    notificationDenied
                      ? 'Browser notifications are blocked in site settings'
                      : browserAlertsEnabled
                        ? 'Disable browser milestone alerts'
                        : 'Enable browser notifications for habit streak milestones'
                  }
                  aria-label={
                    browserAlertsEnabled
                      ? 'Disable browser milestone alerts'
                      : 'Enable browser milestone alerts'
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    borderRadius: 'calc(var(--los-radius-sm) - 1px)',
                    backgroundColor: browserAlertsEnabled ? 'var(--los-surface)' : 'transparent',
                    color: browserAlertsEnabled ? 'var(--los-accent)' : 'var(--los-text-muted)',
                  }}
                >
                  {browserAlertsEnabled ? (
                    <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {notificationDenied ? 'Blocked' : browserAlertsEnabled ? 'Alerts on' : 'Notify'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSettingsOpen((v) => !v)}
                aria-expanded={settingsOpen}
                aria-label="Configure milestone alert thresholds"
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  borderRadius: 'calc(var(--los-radius-sm) - 1px)',
                  backgroundColor: settingsOpen ? 'var(--los-surface)' : 'transparent',
                  color: settingsOpen ? 'var(--los-text)' : 'var(--los-text-muted)',
                }}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                {!compact && <span className="hidden sm:inline">Rules</span>}
              </button>

              <button
                type="button"
                onClick={() =>
                  activeAlerts.length === 1 ? dismissAlert(activeAlerts[0].id) : dismissAllActive()
                }
                aria-label="Dismiss milestone summary alert"
                className="p-1 transition-opacity hover:opacity-75 cursor-pointer"
                style={{ color: 'var(--los-text-muted)' }}
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {activeAlerts.length > 1 && (
            <ul className="space-y-1.5 pt-1.5 border-t" style={{ borderColor: 'var(--los-border)' }}>
              {activeAlerts.map((alert) => (
                <li key={alert.id} className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 truncate">
                    <span className="font-medium" style={{ color: 'var(--los-text)' }}>
                      {alert.habitName}
                    </span>
                    <span className="mx-1.5" style={{ color: 'var(--los-text-muted)' }} aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono-tabular font-semibold" style={{ color: 'var(--los-accent)' }}>
                      {alert.milestoneDays}d milestone
                    </span>
                    <span className="mx-1.5" style={{ color: 'var(--los-text-muted)' }} aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono-tabular" style={{ color: 'var(--los-text-muted)' }}>
                      {alert.consistencyRate30d}% 4-wk rate
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismissAlert(alert.id)}
                    aria-label={`Dismiss ${alert.milestoneDays}-day alert for ${alert.habitName}`}
                    className="p-0.5 shrink-0 cursor-pointer"
                    style={{ color: 'var(--los-text-muted)' }}
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div
          className="flex flex-wrap items-center justify-between gap-2 text-xs py-1.5 border-b"
          style={{ borderColor: 'var(--los-border)' }}
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5" style={{ color: 'var(--los-text-muted)' }}>
            <Award className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--los-accent)' }} aria-hidden="true" />
            <span>
              Milestone alerts at{' '}
              <span className="font-mono-tabular font-medium" style={{ color: 'var(--los-text)' }}>
                {enabledMilestones.map((d) => `${d}d`).join(', ')}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {notificationsSupported && (
              <button
                type="button"
                onClick={() => void toggleBrowserAlerts()}
                className="inline-flex items-center gap-1 font-medium hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                style={{ color: browserAlertsEnabled ? 'var(--los-accent)' : 'var(--los-text-muted)' }}
              >
                {browserAlertsEnabled ? (
                  <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {notificationDenied ? 'Blocked' : browserAlertsEnabled ? 'Browser alerts on' : 'Browser alerts'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              aria-expanded={settingsOpen}
              className="inline-flex items-center gap-1 font-medium hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              style={{ color: 'var(--los-text)' }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{settingsOpen ? 'Close' : 'Configure'}</span>
            </button>
          </div>
        </div>
      )}

      {settingsOpen && (
        <div
          className="px-3 py-2.5 flex flex-col gap-3 border"
          style={{
            borderRadius: 'var(--los-radius-sm)',
            backgroundColor: 'var(--los-surface-muted)',
            borderColor: 'var(--los-border)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--los-text)' }}>
                Automated Streak Milestones
              </div>
              <div className="text-[11px]" style={{ color: 'var(--los-text-muted)' }}>
                Send a summary alert automatically when any habit streak reaches these day counts.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Milestone day thresholds">
            {AVAILABLE_MILESTONES.map((days) => {
              const active = enabledMilestones.includes(days);
              return (
                <button
                  key={days}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleMilestoneThreshold(days)}
                  className="px-2.5 py-1 text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    borderRadius: 'calc(var(--los-radius-sm) - 1px)',
                    backgroundColor: active ? 'var(--los-accent)' : 'var(--los-surface)',
                    color: active ? 'var(--los-accent-fg)' : 'var(--los-text-muted)',
                    border: active ? '1px solid var(--los-accent)' : '1px solid var(--los-border)',
                  }}
                >
                  {days}d
                </button>
              );
            })}
          </div>

          {recentHistory.length > 0 && (
            <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--los-border)' }}>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium" style={{ color: 'var(--los-text-muted)' }}>
                  Recent milestone alerts ({recentHistory.length})
                </span>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="hover:underline underline-offset-4 cursor-pointer"
                  style={{ color: 'var(--los-text-muted)' }}
                >
                  Clear log
                </button>
              </div>
              <ul className="space-y-1">
                {recentHistory.slice(0, 4).map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                    style={{ color: 'var(--los-text-muted)' }}
                  >
                    <span className="truncate">
                      <span className="font-medium" style={{ color: 'var(--los-text)' }}>
                        {item.habitName}
                      </span>{' '}
                      · <span className="font-mono-tabular">{item.milestoneDays}-day streak</span> ·{' '}
                      <span className="font-mono-tabular">{item.consistencyRate30d}% 4-wk rate</span>
                    </span>
                    <span className="font-mono-tabular shrink-0">{formatReadableDate(item.dateIso)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
