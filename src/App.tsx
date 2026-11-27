import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarCheck2,
  CheckSquare,
  Cloud,
  CloudAlert,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AccountSyncMenu } from './components/AccountSyncMenu';
import { AddWidgetModal } from './components/AddWidgetModal';
import { CoverBanner } from './components/CoverBanner';
import { CustomizerDrawer } from './components/CustomizerDrawer';
import { FocusSoundscapesBar } from './components/FocusSoundscapesBar';
import { GlobalSearch } from './components/GlobalSearch';
import { HabitMilestoneToast } from './components/HabitMilestoneToast';
import { LoginTransitionOverlay } from './components/LoginTransitionOverlay';
import { ThemeAmbience } from './components/ThemeAmbience';
import { ThemeLogo } from './components/ThemeLogo';
import { HabitsView } from './components/views/HabitsView';
import { NotesView } from './components/views/NotesView';
import { TasksView } from './components/views/TasksView';
import { BudgetWidget } from './components/widgets/BudgetWidget';
import { ClockCountdownWidget } from './components/widgets/ClockCountdownWidget';
import { DailyQuoteWidget } from './components/widgets/DailyQuoteWidget';
import { FocusTimerWidget } from './components/widgets/FocusTimerWidget';
import { GoalsWidget } from './components/widgets/GoalsWidget';
import { HabitsWidget } from './components/widgets/HabitsWidget';
import { MoodWidget } from './components/widgets/MoodWidget';
import { NotesWidget } from './components/widgets/NotesWidget';
import { ReadingWidget } from './components/widgets/ReadingWidget';
import { ScheduleWidget } from './components/widgets/ScheduleWidget';
import { TasksWidget } from './components/widgets/TasksWidget';
import { WeatherWidget } from './components/widgets/WeatherWidget';
import { WidgetShell } from './components/widgets/WidgetShell';
import { THEME_MOTION_PROFILES, THEME_PRESETS } from './data/themes';
import { useFocusSoundscapes } from './hooks/useFocusSoundscapes';
import { useHabitMilestoneAlerts } from './hooks/useHabitMilestoneAlerts';
import { useLifeOSStore } from './hooks/useLifeOSStore';
import type { NavView, WidgetInstance } from './types/lifeos';
import { getGreeting, getTodayISO } from './utils/dates';

const NAV_ITEMS: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'today', label: 'Today', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks & Projects', icon: CheckSquare },
  { id: 'habits', label: 'Habits & Routines', icon: CalendarCheck2 },
  { id: 'notes', label: 'Notebook', icon: BookOpen },
];

export default function App() {
  const store = useLifeOSStore();
  const soundscapes = useFocusSoundscapes();
  const { data } = store;
  const { theme } = data;
  const habitMilestoneAlerts = useHabitMilestoneAlerts(data.habits);

  const [activeView, setActiveView] = useState<NavView>('today');
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [widgetModalOpen, setWidgetModalOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [draggedWidgetId, setDraggedWidgetId] = useState<string | null>(null);
  const [taskSearchJump, setTaskSearchJump] = useState<{ query: string; version: number }>({
    query: '',
    version: 0,
  });
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [syncPromptDismissed, setSyncPromptDismissed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [store.user?.photoURL]);

  useEffect(() => {
    if (store.showLoginTransition) {
      setActiveView('today');
      setMobileNavOpen(false);
    }
  }, [store.showLoginTransition]);

  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = theme.animationsEnabled && !prefersReducedMotion;
  const motionProfile = THEME_MOTION_PROFILES[theme.presetId] ?? THEME_MOTION_PROFILES.editorial;

  const visibleWidgets = useMemo(
    () => data.widgets.filter((w) => w.visible),
    [data.widgets]
  );

  const todayIso = getTodayISO();
  const now = new Date();
  const greeting = getGreeting(now.getHours());
  const dateDisplay = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(now);

  const openTasksCount = data.tasks.filter((t) => !t.completed).length;
  const habitsDoneToday = data.habits.filter((h) => h.completedDates.includes(todayIso)).length;
  const totalSpent = data.transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const budgetRemaining = Math.max(0, data.monthlyBudgetLimit - totalSpent);

  const activeNavLabel = NAV_ITEMS.find((i) => i.id === activeView)?.label ?? 'Today';
  const activePresetName = THEME_PRESETS.find((p) => p.id === theme.presetId)?.name ?? 'Custom';

  const textureClass =
    theme.canvasTexture === 'dots'
      ? 'los-canvas-dots'
      : theme.canvasTexture === 'grid'
        ? 'los-canvas-grid'
        : theme.canvasTexture === 'paper'
          ? 'los-canvas-paper'
          : '';

  const gridGapClass =
    theme.density === 'compact' ? 'gap-4' : theme.density === 'airy' ? 'gap-7' : 'gap-5';

  const renderWidgetBody = (widget: WidgetInstance) => {
    switch (widget.type) {
      case 'tasks':
        return (
          <TasksWidget
            tasks={data.tasks}
            onAdd={store.addTask}
            onToggle={store.toggleTask}
            onDelete={store.deleteTask}
            onOpenFullView={() => setActiveView('tasks')}
          />
        );
      case 'habits':
        return (
          <HabitsWidget
            habits={data.habits}
            theme={theme}
            milestoneAlerts={habitMilestoneAlerts}
            onToggleDate={store.toggleHabitDate}
            onAdd={store.addHabit}
            onDelete={store.deleteHabit}
            onOpenFullView={() => setActiveView('habits')}
          />
        );
      case 'schedule':
        return (
          <ScheduleWidget
            blocks={data.schedule}
            onAdd={store.addScheduleBlock}
            onToggle={store.toggleScheduleBlock}
            onDelete={store.deleteScheduleBlock}
          />
        );
      case 'focus':
        return (
          <FocusTimerWidget
            tasks={data.tasks}
            sessionsCompleted={data.focusSessionsCompleted}
            onSessionComplete={store.incrementFocusSession}
            soundscapes={soundscapes}
          />
        );
      case 'notes':
        return (
          <NotesWidget
            notes={data.notes}
            activeNoteId={data.activeNoteId}
            onSelectNote={store.setActiveNoteId}
            onCreateNote={store.createNote}
            onUpdateNote={store.updateNote}
            onOpenFullView={() => setActiveView('notes')}
          />
        );
      case 'budget':
        return (
          <BudgetWidget
            monthlyLimit={data.monthlyBudgetLimit}
            transactions={data.transactions}
            onAddTransaction={store.addTransaction}
            onDeleteTransaction={store.deleteTransaction}
            onUpdateLimit={store.setMonthlyBudgetLimit}
          />
        );
      case 'reading':
        return (
          <ReadingWidget
            items={data.readingList}
            onUpdateProgress={store.updateReadingProgress}
            onAdd={store.addReadingItem}
            onDelete={store.deleteReadingItem}
          />
        );
      case 'mood':
        return <MoodWidget logs={data.moodLogs} onSaveToday={store.logTodayMood} />;
      case 'clock':
        return (
          <ClockCountdownWidget
            countdown={data.countdown}
            onUpdateCountdown={store.updateCountdown}
          />
        );
      case 'quote':
        return <DailyQuoteWidget />;
      case 'goals':
        return (
          <GoalsWidget
            goals={data.goals}
            onAddGoal={store.addGoal}
            onDeleteGoal={store.deleteGoal}
            onToggleMilestone={store.toggleGoalMilestone}
            onAddMilestone={store.addGoalMilestone}
            onDeleteMilestone={store.deleteGoalMilestone}
          />
        );
      case 'weather':
        return <WeatherWidget isDark={theme.isDark} />;
      default:
        return null;
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div
        className="h-14 px-5 flex items-center justify-between border-b shrink-0"
        style={{ borderColor: 'var(--los-border)' }}
      >
        <button
          type="button"
          onClick={() => {
            setActiveView('today');
            setMobileNavOpen(false);
          }}
          className="inline-flex items-center gap-2.5 text-lg font-display font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          style={{ color: 'var(--los-text)' }}
        >
          <ThemeLogo
            presetId={theme.presetId}
            animationsEnabled={theme.animationsEnabled}
            size={26}
          />
          <span>{theme.workspaceName || 'LifeOS'}</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded cursor-pointer"
          style={{ color: 'var(--los-text-muted)' }}
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <nav className="p-3 space-y-1 flex-1 overflow-y-auto" aria-label="Workspace navigation">
        <div className="px-2.5 pt-1 pb-1.5 text-xs font-medium" style={{ color: 'var(--los-text-muted)' }}>
          Workspace
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveView(item.id);
                setMobileNavOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              style={{
                borderRadius: 'var(--los-radius-sm)',
                backgroundColor: active ? 'var(--los-accent-soft)' : 'transparent',
                color: active ? 'var(--los-accent)' : 'var(--los-text)',
              }}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        <div className="pt-6">
          <div
            className="px-2.5 pb-1.5 flex items-center justify-between text-xs font-medium"
            style={{ color: 'var(--los-text-muted)' }}
          >
            <span>Quick Themes</span>
            <button
              type="button"
              onClick={() => {
                setCustomizerOpen(true);
                setMobileNavOpen(false);
              }}
              className="hover:underline underline-offset-4 cursor-pointer"
              style={{ color: 'var(--los-accent)' }}
            >
              Edit
            </button>
          </div>
          <div className="space-y-0.5">
            {THEME_PRESETS.map((preset) => {
              const active = theme.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => store.applyThemePreset(preset.id)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    borderRadius: 'var(--los-radius-sm)',
                    backgroundColor: active ? 'var(--los-surface)' : 'transparent',
                    color: active ? 'var(--los-text)' : 'var(--los-text-muted)',
                  }}
                >
                  <span className="truncate">{preset.name}</span>
                  <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                    <span
                      className="w-3 h-3 rounded-full border"
                      style={{
                        backgroundColor: preset.settings.bg,
                        borderColor: preset.settings.border,
                      }}
                    />
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: preset.settings.accent }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="p-3 border-t shrink-0 space-y-2" style={{ borderColor: 'var(--los-border)' }}>
        {store.user ? (
          <div
            className="flex items-center justify-between gap-2 px-2.5 py-2"
            style={{
              borderRadius: 'var(--los-radius-sm)',
              backgroundColor: 'var(--los-surface-muted)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              {store.user.photoURL && !avatarFailed ? (
                <img
                  src={store.user.photoURL}
                  alt={store.user.displayName || 'Account avatar'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-6 h-6 rounded-full object-cover shrink-0"
                />
              ) : (
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0"
                  style={{
                    backgroundColor: 'var(--los-accent)',
                    color: 'var(--los-accent-fg)',
                  }}
                >
                  {(store.user.displayName || store.user.email || 'U').charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <div className="text-xs font-medium truncate" style={{ color: 'var(--los-text)' }}>
                  {store.user.displayName || store.user.email || 'Signed in'}
                </div>
                <div className="text-[11px] truncate flex items-center gap-1.5" style={{ color: 'var(--los-text-muted)' }}>
                  <span>
                    {store.syncStatus === 'syncing'
                      ? 'Syncing…'
                      : store.syncStatus === 'error'
                        ? 'Sync paused'
                        : 'Cloud synced'}
                  </span>
                  {store.syncStatus === 'error' && (
                    <button
                      type="button"
                      onClick={store.retrySync}
                      className="underline underline-offset-2 cursor-pointer"
                      style={{ color: 'var(--los-accent)' }}
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void store.signOutUser()}
              aria-label="Sign out"
              title="Sign out"
              className="p-1.5 rounded transition-opacity hover:opacity-75 shrink-0 cursor-pointer"
              style={{ color: 'var(--los-text-muted)' }}
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => void store.signInWithGoogle()}
              disabled={store.isSigningIn}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
              style={{
                borderRadius: 'var(--los-radius-sm)',
                backgroundColor: 'var(--los-surface)',
                border: '1px solid var(--los-border)',
                color: 'var(--los-text)',
              }}
            >
              <Cloud className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--los-accent)' }} aria-hidden="true" />
              <span className="truncate">
                {store.isSigningIn ? 'Signing in…' : 'Sign in with Google'}
              </span>
            </button>
            <div className="px-1 text-[11px] leading-snug" style={{ color: 'var(--los-text-muted)' }}>
              {store.authError || 'Saved on this device · Sign in for cloud sync'}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setCustomizerOpen(true);
            setMobileNavOpen(false);
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium transition-colors cursor-pointer"
          style={{
            borderRadius: 'var(--los-radius-sm)',
            backgroundColor: 'var(--los-surface)',
            border: '1px solid var(--los-border)',
            color: 'var(--los-text)',
          }}
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Palette className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--los-accent)' }} aria-hidden="true" />
            <span className="truncate">Appearance Studio</span>
          </span>
          <span className="text-[11px] shrink-0" style={{ color: 'var(--los-text-muted)' }}>
            {activePresetName.split(' ')[0]}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <div
        className={`relative flex-1 flex ${textureClass}`}
        style={{ backgroundColor: 'var(--los-bg)', color: 'var(--los-text)' }}
      >
        <ThemeAmbience presetId={theme.presetId} animationsEnabled={theme.animationsEnabled} />

      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:block w-[248px] shrink-0 border-r sticky top-0 h-screen z-20"
        style={{ backgroundColor: 'var(--los-sidebar)', borderColor: 'var(--los-border)' }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/45 backdrop-blur-[2px]"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-[264px] h-full border-r"
            style={{ backgroundColor: 'var(--los-sidebar)', borderColor: 'var(--los-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on Left, Concise Actions on Right */}
        <header
          className="h-14 px-4 sm:px-8 flex items-center justify-between gap-6 border-b sticky top-0 z-30 backdrop-blur-md"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--los-bg) 88%, transparent)',
            borderColor: 'var(--los-border)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ml-1.5 rounded cursor-pointer"
              style={{ color: 'var(--los-text)' }}
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0 whitespace-nowrap">
              <span className="font-medium hidden md:inline" style={{ color: 'var(--los-text-muted)' }}>
                {theme.workspaceName || 'LifeOS'}
              </span>
              <span className="hidden md:inline" style={{ color: 'var(--los-text-muted)' }} aria-hidden="true">
                /
              </span>
              <span className="font-semibold truncate" style={{ color: 'var(--los-text)' }}>
                {activeNavLabel}
              </span>
            </div>
          </div>

          <GlobalSearch
            tasks={data.tasks}
            notes={data.notes}
            habits={data.habits}
            onSelectTask={(task) => {
              setTaskSearchJump((prev) => ({ query: task.title, version: prev.version + 1 }));
              setActiveView('tasks');
            }}
            onToggleTask={store.toggleTask}
            onSelectNote={(noteId) => {
              store.setActiveNoteId(noteId);
              setActiveView('notes');
            }}
            onSelectHabit={() => {
              setActiveView('habits');
            }}
            onToggleHabitToday={store.toggleHabitDate}
          />

          <div className="flex items-center gap-2.5 shrink-0">
            {activeView === 'today' && (
              <button
                type="button"
                onClick={() => setWidgetModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: 'var(--los-surface)',
                  border: '1px solid var(--los-border)',
                  borderRadius: 'var(--los-radius-sm)',
                  color: 'var(--los-text)',
                }}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Widget</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setCustomizerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--los-accent)',
                color: 'var(--los-accent-fg)',
                borderRadius: 'var(--los-radius-sm)',
              }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Customize</span>
            </button>

            <AccountSyncMenu
              user={store.user}
              authReady={store.authReady}
              isSigningIn={store.isSigningIn}
              syncStatus={store.syncStatus}
              syncError={store.syncError}
              onSignIn={() => void store.signInWithGoogle()}
              onSignOut={() => void store.signOutUser()}
              onRetrySync={store.retrySync}
            />
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${activeView}-${theme.presetId}`}
              initial={
                shouldAnimate
                  ? {
                      opacity: 0,
                      y: motionProfile.enterOffsetY,
                      x: motionProfile.enterOffsetX,
                    }
                  : false
              }
              animate={{ opacity: 1, y: 0, x: 0 }}
              exit={shouldAnimate ? { opacity: 0 } : undefined}
              transition={
                shouldAnimate
                  ? { duration: motionProfile.duration, ease: motionProfile.ease }
                  : { duration: 0 }
              }
            >
              {activeView === 'today' && (
                <div className="flex flex-col gap-7">
                  {theme.showCover && theme.coverId !== 'none' && (
                    <CoverBanner
                      coverId={theme.coverId}
                      onCustomizeCover={() => setCustomizerOpen(true)}
                    />
                  )}

                  {/* Workspace Hero Header + Unboxed 4-Column Metric Strip */}
                  <section className="flex flex-col gap-5">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                      <div>
                        <h1
                          className="text-2xl sm:text-4xl font-display font-semibold tracking-tight"
                          style={{ color: 'var(--los-text)' }}
                        >
                          {greeting}
                        </h1>
                        <p className="text-sm mt-1.5" style={{ color: 'var(--los-text-muted)' }}>
                          {dateDisplay}
                          {store.user && (
                            <>
                              {' · '}
                              <span>
                                {store.syncStatus === 'syncing'
                                  ? 'Syncing to Firebase…'
                                  : store.syncStatus === 'error'
                                    ? 'Cloud sync paused'
                                    : 'Cloud synced'}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    {store.authReady && !store.user && !syncPromptDismissed && (
                      <div
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border"
                        style={{
                          backgroundColor: 'var(--los-surface)',
                          borderColor: 'var(--los-border)',
                          borderRadius: 'var(--los-radius-sm)',
                        }}
                      >
                        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                          <Cloud
                            className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0"
                            style={{ color: 'var(--los-accent)' }}
                            aria-hidden="true"
                          />
                          <div className="text-xs leading-relaxed" style={{ color: 'var(--los-text-muted)' }}>
                            <span className="font-medium" style={{ color: 'var(--los-text)' }}>
                              Sync with Firebase.
                            </span>{' '}
                            Sign in with Google so your notes, goals, schedules, budget, and tasks stay backed up across reloads and devices.
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => void store.signInWithGoogle()}
                            disabled={store.isSigningIn}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer disabled:opacity-60"
                            style={{
                              backgroundColor: 'var(--los-accent)',
                              color: 'var(--los-accent-fg)',
                              borderRadius: 'var(--los-radius-sm)',
                            }}
                          >
                            <span>{store.isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSyncPromptDismissed(true)}
                            aria-label="Dismiss cloud sync prompt"
                            className="p-1.5 transition-opacity hover:opacity-70 cursor-pointer"
                            style={{ color: 'var(--los-text-muted)' }}
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}

                    {(store.syncError || store.authError) && (
                      <div
                        role="alert"
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-2.5 border text-xs"
                        style={{
                          backgroundColor: 'var(--los-surface-muted)',
                          borderColor: 'var(--los-border)',
                          borderRadius: 'var(--los-radius-sm)',
                          color: 'var(--los-text)',
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CloudAlert className="w-4 h-4 shrink-0 text-amber-500" aria-hidden="true" />
                          <span className="leading-snug">{store.syncError || store.authError}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {store.syncError && store.user && (
                            <button
                              type="button"
                              onClick={store.retrySync}
                              className="inline-flex items-center gap-1 font-medium hover:underline underline-offset-4 cursor-pointer"
                              style={{ color: 'var(--los-accent)' }}
                            >
                              <RefreshCw className="w-3 h-3" aria-hidden="true" />
                              <span>Retry</span>
                            </button>
                          )}
                          {store.authError && (
                            <button
                              type="button"
                              onClick={store.clearAuthError}
                              aria-label="Dismiss sign-in notice"
                              className="p-1 cursor-pointer"
                              style={{ color: 'var(--los-text-muted)' }}
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    <div
                      className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-6 py-4 border-y"
                      style={{ borderColor: 'var(--los-border)' }}
                    >
                      <div>
                        <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                          Open Priorities
                        </div>
                        <div className="font-mono-tabular text-2xl font-semibold mt-1" style={{ color: 'var(--los-text)' }}>
                          {openTasksCount}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                          Habits Today
                        </div>
                        <div className="font-mono-tabular text-2xl font-semibold mt-1" style={{ color: 'var(--los-text)' }}>
                          {data.habits.length > 0 ? `${habitsDoneToday}/${data.habits.length}` : '0'}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                          Budget Remaining
                        </div>
                        <div className="font-mono-tabular text-2xl font-semibold mt-1" style={{ color: 'var(--los-text)' }}>
                          ₱{budgetRemaining.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs" style={{ color: 'var(--los-text-muted)' }}>
                          Focus Sessions
                        </div>
                        <div className="font-mono-tabular text-2xl font-semibold mt-1" style={{ color: 'var(--los-text)' }}>
                          {data.focusSessionsCompleted}
                        </div>
                      </div>
                    </div>

                    <FocusSoundscapesBar controller={soundscapes} />
                  </section>

                  {/* Customizable Notion-Style Widget Canvas */}
                  {visibleWidgets.length === 0 ? (
                    <div className="los-card py-16 px-6 text-center flex flex-col items-center gap-3">
                      <h2 className="text-lg font-display font-semibold" style={{ color: 'var(--los-text)' }}>
                        Your Today canvas is clear
                      </h2>
                      <p className="text-sm max-w-md" style={{ color: 'var(--los-text-muted)' }}>
                        Add modular widgets for tasks, habits, goals, time blocks, focus sessions, notes, budget, or reading to compose your personal workspace.
                      </p>
                      <button
                        type="button"
                        onClick={() => setWidgetModalOpen(true)}
                        className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--los-accent)',
                          color: 'var(--los-accent-fg)',
                          borderRadius: 'var(--los-radius-sm)',
                        }}
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Add Your First Widget</span>
                      </button>
                    </div>
                  ) : (
                    <div className={`grid grid-cols-1 xl:grid-cols-2 items-start ${gridGapClass}`}>
                      {visibleWidgets.map((widget, idx) => (
                        <WidgetShell
                          key={`${widget.id}-${theme.presetId}`}
                          widget={widget}
                          density={theme.density}
                          presetId={theme.presetId}
                          animationsEnabled={theme.animationsEnabled}
                          index={idx}
                          isFirst={idx === 0}
                          isLast={idx === visibleWidgets.length - 1}
                          onMoveUp={() => store.moveWidget(widget.id, 'up')}
                          onMoveDown={() => store.moveWidget(widget.id, 'down')}
                          onToggleSpan={() => store.toggleWidgetSpan(widget.id)}
                          onHide={() => store.hideWidget(widget.id)}
                          onDragStart={() => setDraggedWidgetId(widget.id)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (draggedWidgetId && draggedWidgetId !== widget.id) {
                              store.reorderWidgetsById(draggedWidgetId, widget.id);
                            }
                            setDraggedWidgetId(null);
                          }}
                        >
                          {renderWidgetBody(widget)}
                        </WidgetShell>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeView === 'tasks' && (
                <TasksView
                  tasks={data.tasks}
                  externalSearch={taskSearchJump.query}
                  externalSearchVersion={taskSearchJump.version}
                  onAdd={store.addTask}
                  onToggle={store.toggleTask}
                  onUpdatePriority={store.updateTaskPriority}
                  onDelete={store.deleteTask}
                />
              )}

              {activeView === 'habits' && (
                <HabitsView
                  habits={data.habits}
                  theme={theme}
                  milestoneAlerts={habitMilestoneAlerts}
                  onToggleDate={store.toggleHabitDate}
                  onAdd={store.addHabit}
                  onDelete={store.deleteHabit}
                />
              )}

              {activeView === 'notes' && (
                <NotesView
                  notes={data.notes}
                  activeNoteId={data.activeNoteId}
                  onSelectNote={store.setActiveNoteId}
                  onCreateNote={store.createNote}
                  onUpdateNote={store.updateNote}
                  onDeleteNote={store.deleteNote}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Add / Toggle Widget Library Modal */}
      <AddWidgetModal
        open={widgetModalOpen}
        widgets={data.widgets}
        onClose={() => setWidgetModalOpen(false)}
        onToggleWidget={store.toggleWidgetVisibility}
      />

      {/* Live Appearance & Theme Customizer Slide-Over */}
      <CustomizerDrawer
        open={customizerOpen}
        theme={theme}
        onClose={() => setCustomizerOpen(false)}
        onApplyPreset={store.applyThemePreset}
        onUpdateTheme={store.updateTheme}
        onToggleDarkMode={store.toggleDarkMode}
        onExportJSON={store.exportConfigJSON}
        onImportJSON={store.importConfigJSON}
        onResetAll={store.resetAllData}
      />
      {/* Automated Habit Milestone Summary Toast */}
      <HabitMilestoneToast
        alert={habitMilestoneAlerts.toastAlert}
        animationsEnabled={theme.animationsEnabled}
        showViewHabitsAction={activeView !== 'habits'}
        onViewHabits={() => setActiveView('habits')}
        onDismiss={habitMilestoneAlerts.dismissToast}
      />

      {/* Login Logo & Text Transition Overlay */}
      <LoginTransitionOverlay
        visible={store.showLoginTransition}
        workspaceName={theme.workspaceName || 'LifeOS'}
        presetId={theme.presetId}
        userDisplayName={store.user?.displayName}
        syncStatus={store.syncStatus}
        onComplete={store.dismissLoginTransition}
      />
      </div>
    </div>
  );
}
