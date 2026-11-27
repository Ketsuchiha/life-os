import type { LifeOSData } from '../types/lifeos';
import { THEME_PRESETS } from './themes';

export function createInitialData(): LifeOSData {
  const defaultPreset = THEME_PRESETS[0].settings;

  return {
    theme: {
      ...defaultPreset,
      workspaceName: 'LifeOS',
      userName: '',
    },
    widgets: [
      { id: 'w-quote', type: 'quote', title: 'Daily Quote', span: 2, visible: true },
      { id: 'w-weather', type: 'weather', title: 'Weather', span: 1, visible: true },
      { id: 'w-tasks', type: 'tasks', title: 'Daily Priorities', span: 1, visible: true },
      { id: 'w-schedule', type: 'schedule', title: 'Today’s Time Blocks', span: 1, visible: true },
      { id: 'w-habits', type: 'habits', title: 'Habit Matrix', span: 2, visible: true },
      { id: 'w-focus', type: 'focus', title: 'Focus Timer', span: 1, visible: true },
      { id: 'w-goals', type: 'goals', title: 'Goals & Milestones', span: 1, visible: true },
      { id: 'w-budget', type: 'budget', title: 'Monthly Budget', span: 1, visible: true },
      { id: 'w-reading', type: 'reading', title: 'Reading & Learning Shelf', span: 1, visible: true },
      { id: 'w-notes', type: 'notes', title: 'Quick Scratchpad', span: 2, visible: true },
      { id: 'w-mood', type: 'mood', title: 'Daily Check-In', span: 1, visible: true },
      { id: 'w-clock', type: 'clock', title: 'Clock & Milestone Countdown', span: 1, visible: false },
    ],
    tasks: [],
    habits: [],
    schedule: [],
    notes: [],
    activeNoteId: '',
    monthlyBudgetLimit: 0,
    transactions: [],
    readingList: [],
    moodLogs: [],
    countdown: {
      title: '',
      targetDate: '',
      location: '',
    },
    goals: [],
    focusSessionsCompleted: 0,
  };
}
