import { createInitialData } from '../data/initialData';
import type { LifeOSData } from '../types/lifeos';

export const STORAGE_KEY = 'lifeos_workspace_v1';
const DEMO_MIGRATION_KEY = 'lifeos_demo_removed_v1';
const IDB_NAME = 'lifeos_persistent_db';
const IDB_STORE = 'workspace';
const IDB_KEY = 'current';

const LEGACY_DEMO_TASK_TITLES = new Set([
  'Finalize quarterly product roadmap review notes',
  'Book dental check-up and refill prescription',
  'Review monthly index fund allocation and savings transfer',
  'Sketch apartment shelving measurements before weekend',
  'Draft outline for Sunday newsletter essay on digital calm',
  'Order fresh whole-bean espresso and ceramic filter papers',
]);

const LEGACY_DEMO_HABIT_NAMES = new Set([
  'Morning mobility & sunlight',
  'Deep reading (no screens)',
  'Hydration target (2.5L)',
  'Evening shutdown journal',
]);

const LEGACY_DEMO_SCHEDULE_TITLES = new Set([
  'Deep work block — Roadmap synthesis',
  'Design critique & sprint alignment',
  'Midday walk & lunch away from desk',
  'Personal finance review & inbox zero',
  'Strength training session',
]);

const LEGACY_DEMO_NOTE_TITLES = new Set([
  'Weekly Operating Notes',
  'Kyoto Autumn Itinerary',
  'Home Studio Upgrades',
]);

const LEGACY_DEMO_TX_LABELS = new Set([
  'Weekly farmers market & groceries',
  'Transit pass renewal',
  'Specialty coffee & pastry',
  'Monthly climbing gym membership',
  'Hardcover architecture book',
  'Utilities & fiber internet',
]);

const LEGACY_DEMO_READING_TITLES = new Set([
  'The Timeless Way of Building',
  'Four Thousand Weeks',
  'Typography & Grid Systems',
]);

const LEGACY_DEMO_GOAL_TITLES = new Set([
  'Run a Half Marathon Under 1:55',
  'Publish 12 Long-Form Studio Essays',
  'Build 6-Month Emergency Runway',
]);

const LEGACY_DEMO_MOOD_NOTES = new Set([
  'Wrapped sprint prototype ahead of schedule.',
  'Quiet evening walk and finished two chapters.',
  'Strong morning run and clear priorities.',
  'Slow rainy afternoon, good journaling session.',
  'Steady momentum through morning deep work.',
]);

function stripLegacyDemoItems(data: LifeOSData): LifeOSData {
  const tasks = data.tasks.filter((t) => !(t.id.startsWith('t-') && LEGACY_DEMO_TASK_TITLES.has(t.title)));
  const habits = data.habits.filter((h) => !(h.id.startsWith('h-') && LEGACY_DEMO_HABIT_NAMES.has(h.name)));
  const schedule = data.schedule.filter(
    (s) => !(s.id.startsWith('s-') && LEGACY_DEMO_SCHEDULE_TITLES.has(s.title))
  );
  const notes = data.notes.filter((n) => !(n.id.startsWith('n-') && LEGACY_DEMO_NOTE_TITLES.has(n.title)));
  const transactions = data.transactions.filter(
    (tx) => !(tx.id.startsWith('b-') && LEGACY_DEMO_TX_LABELS.has(tx.label))
  );
  const readingList = data.readingList.filter(
    (r) => !(r.id.startsWith('r-') && LEGACY_DEMO_READING_TITLES.has(r.title))
  );
  const goals = data.goals.filter((g) => !(g.id.startsWith('g-') && LEGACY_DEMO_GOAL_TITLES.has(g.title)));
  const moodLogs = data.moodLogs.filter((m) => !LEGACY_DEMO_MOOD_NOTES.has(m.note));

  const hadDemoTransactions = transactions.length < data.transactions.length;
  const monthlyBudgetLimit =
    hadDemoTransactions && transactions.length === 0 && data.monthlyBudgetLimit === 2400
      ? 0
      : data.monthlyBudgetLimit;

  const isDemoCountdown =
    data.countdown.title === 'Autumn Trip to Kyoto' && data.countdown.location === 'Kyoto, Japan';
  const countdown = isDemoCountdown ? { title: '', targetDate: '', location: '' } : data.countdown;

  const activeNoteId = notes.some((n) => n.id === data.activeNoteId) ? data.activeNoteId : notes[0]?.id ?? '';

  const hadAnyDemoRemoved =
    tasks.length !== data.tasks.length ||
    habits.length !== data.habits.length ||
    schedule.length !== data.schedule.length ||
    notes.length !== data.notes.length ||
    transactions.length !== data.transactions.length ||
    readingList.length !== data.readingList.length ||
    goals.length !== data.goals.length ||
    moodLogs.length !== data.moodLogs.length ||
    isDemoCountdown;

  const focusSessionsCompleted =
    hadAnyDemoRemoved && data.focusSessionsCompleted === 3 ? 0 : data.focusSessionsCompleted;

  return {
    ...data,
    theme: {
      ...data.theme,
      userName: data.theme.userName === 'Elena' ? '' : data.theme.userName,
    },
    tasks,
    habits,
    schedule,
    notes,
    activeNoteId,
    monthlyBudgetLimit,
    transactions,
    readingList,
    moodLogs,
    countdown,
    goals,
    focusSessionsCompleted,
  };
}

function clearLegacyDemoMilestoneAlerts(): void {
  try {
    const raw = localStorage.getItem('lifeos_habit_milestone_alerts_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter(
          (item: { habitName?: string }) => !item?.habitName || !LEGACY_DEMO_HABIT_NAMES.has(item.habitName)
        );
        localStorage.setItem('lifeos_habit_milestone_alerts_v1', JSON.stringify(cleaned));
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export function mergeWithDefaults(parsed: Partial<LifeOSData> | null | undefined): LifeOSData {
  const fallback = createInitialData();
  if (!parsed || typeof parsed !== 'object') return fallback;

  const widgets =
    Array.isArray(parsed.widgets) && parsed.widgets.length > 0
      ? [
          ...fallback.widgets.filter(
            (fw) => fw.visible && !parsed.widgets!.some((pw) => pw.type === fw.type)
          ),
          ...parsed.widgets,
          ...fallback.widgets.filter(
            (fw) => !fw.visible && !parsed.widgets!.some((pw) => pw.type === fw.type)
          ),
        ]
      : fallback.widgets;

  const notes = Array.isArray(parsed.notes) ? parsed.notes : fallback.notes;
  const activeNoteId =
    typeof parsed.activeNoteId === 'string' && notes.some((n) => n.id === parsed.activeNoteId)
      ? parsed.activeNoteId
      : notes[0]?.id ?? '';

  return {
    ...fallback,
    ...parsed,
    theme: {
      ...fallback.theme,
      ...(parsed.theme ?? {}),
    },
    widgets,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : fallback.tasks,
    habits: Array.isArray(parsed.habits) ? parsed.habits : fallback.habits,
    schedule: Array.isArray(parsed.schedule) ? parsed.schedule : fallback.schedule,
    notes,
    activeNoteId,
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : fallback.transactions,
    readingList: Array.isArray(parsed.readingList) ? parsed.readingList : fallback.readingList,
    moodLogs: Array.isArray(parsed.moodLogs) ? parsed.moodLogs : fallback.moodLogs,
    countdown: parsed.countdown ?? fallback.countdown,
    goals: Array.isArray(parsed.goals) ? parsed.goals : fallback.goals,
    monthlyBudgetLimit:
      typeof parsed.monthlyBudgetLimit === 'number' && Number.isFinite(parsed.monthlyBudgetLimit)
        ? parsed.monthlyBudgetLimit
        : fallback.monthlyBudgetLimit,
    focusSessionsCompleted:
      typeof parsed.focusSessionsCompleted === 'number' && Number.isFinite(parsed.focusSessionsCompleted)
        ? parsed.focusSessionsCompleted
        : fallback.focusSessionsCompleted,
  };
}

export function loadLocalWorkspaceSync(): { data: LifeOSData; foundInStorage: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const alreadyMigrated = localStorage.getItem(DEMO_MIGRATION_KEY) === 'true';

    if (!raw) {
      if (!alreadyMigrated) {
        localStorage.setItem(DEMO_MIGRATION_KEY, 'true');
        clearLegacyDemoMilestoneAlerts();
      }
      return { data: createInitialData(), foundInStorage: false };
    }

    const parsed = JSON.parse(raw) as Partial<LifeOSData>;
    let merged = mergeWithDefaults(parsed);

    if (!alreadyMigrated) {
      merged = stripLegacyDemoItems(merged);
      localStorage.setItem(DEMO_MIGRATION_KEY, 'true');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      clearLegacyDemoMilestoneAlerts();
    }

    return { data: merged, foundInStorage: true };
  } catch {
    return { data: createInitialData(), foundInStorage: false };
  }
}

export function saveLocalWorkspaceSync(data: LifeOSData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore localStorage quota errors; IndexedDB backup handles larger payloads
  }
}

function openBackupDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(IDB_STORE)) {
          database.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveWorkspaceToIndexedDB(data: LifeOSData): Promise<void> {
  const database = await openBackupDb();
  if (!database) return;
  return new Promise((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(data, IDB_KEY);
      tx.oncomplete = () => {
        database.close();
        resolve();
      };
      tx.onerror = () => {
        database.close();
        resolve();
      };
    } catch {
      database.close();
      resolve();
    }
  });
}

export async function loadWorkspaceFromIndexedDB(): Promise<LifeOSData | null> {
  const database = await openBackupDb();
  if (!database) return null;
  return new Promise((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        database.close();
        if (req.result && typeof req.result === 'object') {
          const merged = mergeWithDefaults(req.result as Partial<LifeOSData>);
          resolve(stripLegacyDemoItems(merged));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        database.close();
        resolve(null);
      };
    } catch {
      database.close();
      resolve(null);
    }
  });
}
