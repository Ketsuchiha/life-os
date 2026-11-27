export type ThemePresetId = 'editorial' | 'cozy' | 'scifi' | 'vintage' | 'obsidian';

export type SurfaceStyle = 'bordered' | 'elevated' | 'flat';

export type DensityMode = 'compact' | 'balanced' | 'airy';

export type CanvasTexture = 'none' | 'dots' | 'grid' | 'paper';

export type CoverAssetId = 'minimal' | 'cozy' | 'scifi' | 'vintage' | 'gradient' | 'none';

export type FontScale = 'compact' | 'default' | 'comfortable';

export interface ThemeSettings {
  presetId: ThemePresetId;
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceMuted: string;
  sidebar: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  displayFont: string;
  bodyFont: string;
  monoFont: string;
  fontScale: FontScale;
  radius: number;
  surfaceStyle: SurfaceStyle;
  density: DensityMode;
  canvasTexture: CanvasTexture;
  coverId: CoverAssetId;
  showCover: boolean;
  animationsEnabled: boolean;
  workspaceName: string;
  userName: string;
}

export type WidgetType =
  | 'tasks'
  | 'habits'
  | 'focus'
  | 'notes'
  | 'schedule'
  | 'budget'
  | 'reading'
  | 'mood'
  | 'clock'
  | 'quote'
  | 'goals'
  | 'weather';

export type WidgetSpan = 1 | 2;

export interface WidgetInstance {
  id: string;
  type: WidgetType;
  title: string;
  span: WidgetSpan;
  visible: boolean;
}

export type TaskPriority = 'High' | 'Medium' | 'Low';

export interface TaskItem {
  id: string;
  title: string;
  category: string;
  priority: TaskPriority;
  dueDate: string;
  completed: boolean;
  createdAt: string;
}

export interface HabitItem {
  id: string;
  name: string;
  cadence: string;
  targetDaysPerWeek: number;
  completedDates: string[];
}

export interface ScheduleBlock {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  area: string;
  completed: boolean;
}

export interface NoteChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface NoteDocument {
  id: string;
  title: string;
  folder: string;
  updatedAt: string;
  content: string;
  checklist: NoteChecklistItem[];
}

export interface BudgetTransaction {
  id: string;
  label: string;
  category: string;
  amount: number;
  type: 'expense' | 'income';
  date: string;
}

export interface ReadingItem {
  id: string;
  title: string;
  author: string;
  kind: 'Book' | 'Course' | 'Essay';
  currentUnit: number;
  totalUnits: number;
  unitLabel: string;
}

export type MoodLabel = 'Calm' | 'Energized' | 'Focused' | 'Reflective' | 'Tired';

export interface MoodEntry {
  date: string;
  mood: MoodLabel;
  note: string;
}

export interface CountdownTarget {
  title: string;
  targetDate: string;
  location: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  category: string;
  targetDate: string;
  milestones: GoalMilestone[];
}

export type NavView = 'today' | 'tasks' | 'habits' | 'notes';

export interface LifeOSData {
  theme: ThemeSettings;
  widgets: WidgetInstance[];
  tasks: TaskItem[];
  habits: HabitItem[];
  schedule: ScheduleBlock[];
  notes: NoteDocument[];
  activeNoteId: string;
  monthlyBudgetLimit: number;
  transactions: BudgetTransaction[];
  readingList: ReadingItem[];
  moodLogs: MoodEntry[];
  countdown: CountdownTarget;
  goals: GoalItem[];
  focusSessionsCompleted: number;
}
