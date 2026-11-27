import React, { useId, useMemo, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { HabitItem, ThemeSettings } from '../../types/lifeos';
import { computeHabitWeeklyConsistency, type HabitWeeklyPoint } from '../../utils/dates';

interface HabitConsistencyChartProps {
  habits: HabitItem[];
  theme: ThemeSettings;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: HabitWeeklyPoint }>;
  isSingleHabit: boolean;
  habitName?: string;
}

function ConsistencyTooltip({ active, payload, isSingleHabit, habitName }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div
      className="px-3 py-2 text-xs shadow-sm"
      style={{
        backgroundColor: 'var(--los-surface)',
        border: '1px solid var(--los-border)',
        borderRadius: 'var(--los-radius-sm)',
        color: 'var(--los-text)',
      }}
    >
      <div className="font-medium" style={{ color: 'var(--los-text-muted)' }}>
        {point.rangeLabel}
        {isSingleHabit && habitName ? ` · ${habitName}` : ''}
      </div>
      <div className="mt-1 flex items-baseline gap-2 font-mono-tabular">
        <span className="text-sm font-semibold" style={{ color: 'var(--los-accent)' }}>
          {point.rate}%
        </span>
        <span className="text-[11px]" style={{ color: 'var(--los-text-muted)' }}>
          {point.completed}/{point.possible} {isSingleHabit ? 'target days' : 'check-ins'}
        </span>
      </div>
    </div>
  );
}

export function HabitConsistencyChart({ habits, theme }: HabitConsistencyChartProps) {
  const [selectedHabitId, setSelectedHabitId] = useState<string>('all');
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = theme.animationsEnabled && !prefersReducedMotion;
  const rawId = useId();
  const gradientId = `habit-consistency-fill-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const selectedHabit = useMemo(
    () => (selectedHabitId === 'all' ? null : habits.find((h) => h.id === selectedHabitId) ?? null),
    [habits, selectedHabitId]
  );

  const effectiveScopeId = selectedHabit ? selectedHabit.id : 'all';

  const summary = useMemo(
    () => computeHabitWeeklyConsistency(habits, effectiveScopeId, 4),
    [habits, effectiveScopeId]
  );

  const deltaSign = summary.weekDelta > 0 ? '+' : '';
  const deltaText =
    summary.weekDelta === 0
      ? 'Steady vs last wk'
      : `${deltaSign}${summary.weekDelta}% vs last wk`;

  const deltaColorClass =
    summary.weekDelta > 0
      ? 'text-emerald-600 dark:text-emerald-400'
      : summary.weekDelta < 0
        ? 'text-amber-600 dark:text-amber-400'
        : '';

  // Resolved theme tokens for reliable SVG rendering across all presets & Light/Dark mode
  const accentColor = theme.accent;
  const surfaceColor = theme.surfaceStyle === 'flat' ? theme.surfaceMuted : theme.surface;
  const borderColor = theme.border;
  const mutedTextColor = theme.textMuted;
  const topGradientOpacity = theme.isDark ? 0.34 : 0.22;
  const bottomGradientOpacity = theme.isDark ? 0.03 : 0.01;

  return (
    <section
      aria-label="Habit Consistency weekly trend"
      className="pt-4 border-t flex flex-col gap-3"
      style={{ borderColor: 'var(--los-border)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold tracking-tight" style={{ color: 'var(--los-text)' }}>
            Habit Consistency
          </h3>
          {habits.length > 0 && (
            <div
              className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs"
              style={{ color: 'var(--los-text-muted)' }}
            >
              <span>
                <span className="font-mono-tabular font-semibold" style={{ color: 'var(--los-text)' }}>
                  {summary.averageRate}%
                </span>{' '}
                4-wk avg
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-mono-tabular font-medium ${deltaColorClass}`}
                style={summary.weekDelta === 0 ? { color: 'var(--los-text-muted)' } : undefined}
              >
                {deltaText}
              </span>
              {selectedHabit && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    Target {selectedHabit.targetDaysPerWeek}d/wk
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {habits.length > 0 && (
          <select
            value={effectiveScopeId}
            onChange={(e) => setSelectedHabitId(e.target.value)}
            aria-label="Filter habit consistency trend"
            className="los-input px-2.5 py-1.5 text-xs font-medium max-w-[200px] truncate cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--los-surface)',
              color: 'var(--los-text)',
              borderColor: 'var(--los-border)',
            }}
          >
            <option
              value="all"
              style={{ backgroundColor: surfaceColor, color: theme.text }}
            >
              All habits (avg)
            </option>
            {habits.map((h) => (
              <option
                key={h.id}
                value={h.id}
                style={{ backgroundColor: surfaceColor, color: theme.text }}
              >
                {h.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {habits.length === 0 ? (
        <div
          className="py-6 text-center text-xs"
          style={{ color: 'var(--los-text-muted)' }}
        >
          Weekly consistency trends over the last month will appear once you add a routine above.
        </div>
      ) : (
        <div className="w-full h-[168px] min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              key={`${theme.presetId}-${theme.isDark ? 'dark' : 'light'}-${effectiveScopeId}`}
              data={summary.points}
              margin={{ top: 10, right: 12, left: -14, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={accentColor} stopOpacity={topGradientOpacity} />
                  <stop offset="95%" stopColor={accentColor} stopOpacity={bottomGradientOpacity} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke={borderColor}
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tickMargin={8}
                tick={{
                  fill: mutedTextColor,
                  fontSize: 11,
                }}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 50, 100]}
                axisLine={false}
                tickLine={false}
                tickMargin={6}
                tickFormatter={(value: number) => `${value}%`}
                tick={{
                  fill: mutedTextColor,
                  fontSize: 11,
                  fontFamily: theme.monoFont,
                }}
              />
              {summary.averageRate > 0 && summary.averageRate < 100 && (
                <ReferenceLine
                  y={summary.averageRate}
                  stroke={accentColor}
                  strokeOpacity={theme.isDark ? 0.42 : 0.32}
                  strokeDasharray="4 4"
                />
              )}
              <Tooltip
                cursor={{
                  stroke: borderColor,
                  strokeWidth: 1,
                  strokeDasharray: '3 3',
                }}
                content={
                  <ConsistencyTooltip
                    isSingleHabit={effectiveScopeId !== 'all'}
                    habitName={selectedHabit?.name}
                  />
                }
              />
              <Area
                type="monotone"
                dataKey="rate"
                stroke={accentColor}
                strokeWidth={2.25}
                fill={`url(#${gradientId})`}
                dot={{
                  r: 3.5,
                  fill: surfaceColor,
                  stroke: accentColor,
                  strokeWidth: 2,
                }}
                activeDot={{
                  r: 5,
                  fill: accentColor,
                  stroke: surfaceColor,
                  strokeWidth: 2,
                }}
                isAnimationActive={shouldAnimate}
                animationDuration={320}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
