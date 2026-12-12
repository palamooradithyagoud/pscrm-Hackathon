import { getStoredAuthUser } from '../api/authApi';

export const DAILY_GOAL_TARGET = 30;
export const DAILY_MILESTONE_THRESHOLDS = [0, 8, 15, 23, 30] as const;
export const DAILY_GOAL_EVENT = 'rankup:daily-goal-updated';

const DAILY_SOLVED_STORAGE_KEY = 'rankup_daily_solved_v1';
const MAX_STORED_DAYS = 60;

type DailySolvedStore = Record<string, Record<string, string[]>>;

export interface DailyGoalSnapshot {
  dateKey: string;
  solvedToday: number;
  target: number;
  progressRatio: number;
  progressPct: number;
  activeStageIndex: number;
  streakDays: number;
  goalDaysCompleted: number;
}

/** Return local calendar date in YYYY-MM-DD format so daily progress resets at local midnight. */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getActiveScope(): string {
  const user = getStoredAuthUser();
  return user?.user_id ? `user:${user.user_id}` : 'guest';
}

function readStore(): DailySolvedStore {
  try {
    const raw = localStorage.getItem(DAILY_SOLVED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as DailySolvedStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: DailySolvedStore): void {
  try {
    localStorage.setItem(DAILY_SOLVED_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

function pruneOldDays(daysMap: Record<string, string[]>): Record<string, string[]> {
  const keys = Object.keys(daysMap).sort();
  if (keys.length <= MAX_STORED_DAYS) return daysMap;
  const keepKeys = keys.slice(keys.length - MAX_STORED_DAYS);
  const pruned: Record<string, string[]> = {};
  for (const key of keepKeys) {
    pruned[key] = daysMap[key];
  }
  return pruned;
}

/** Record unique solved/answered question IDs for the current local calendar day. */
export function recordDailySolvedQuestions(
  questionIds: string[],
  date: Date = new Date(),
): DailyGoalSnapshot {
  const cleanIds = questionIds.map((id) => id.trim()).filter(Boolean);
  if (cleanIds.length === 0) {
    return getDailyGoalSnapshot(date);
  }

  const scope = getActiveScope();
  const todayKey = getLocalDateKey(date);
  const store = readStore();
  const scopeMap = { ...(store[scope] ?? {}) };
  const existing = new Set(Array.isArray(scopeMap[todayKey]) ? scopeMap[todayKey] : []);

  let changed = false;
  for (const qId of cleanIds) {
    if (!existing.has(qId)) {
      existing.add(qId);
      changed = true;
    }
  }

  if (changed) {
    scopeMap[todayKey] = Array.from(existing);
    store[scope] = pruneOldDays(scopeMap);
    writeStore(store);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(DAILY_GOAL_EVENT));
    }
  }

  return getDailyGoalSnapshot(date);
}

/** Map today's solved question count onto the 5 milestone stages (0..4). */
export function getDailyStageIndex(solvedToday: number): number {
  for (let i = DAILY_MILESTONE_THRESHOLDS.length - 1; i >= 0; i--) {
    if (solvedToday >= DAILY_MILESTONE_THRESHOLDS[i]) {
      return i;
    }
  }
  return 0;
}

function computeStreakDays(scopeMap: Record<string, string[]>, now: Date): number {
  let streak = 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayCount = (scopeMap[getLocalDateKey(cursor)] ?? []).length;

  // If today has 0 solves so far, allow continuing yesterday's active streak until midnight.
  if (todayCount === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < MAX_STORED_DAYS; i++) {
    const key = getLocalDateKey(cursor);
    if ((scopeMap[key]?.length ?? 0) > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

/** Compute today's solved count, 0..1 progress, milestone stage (0..4), and streak stats. */
export function getDailyGoalSnapshot(now: Date = new Date()): DailyGoalSnapshot {
  const scope = getActiveScope();
  const dateKey = getLocalDateKey(now);
  const store = readStore();
  const scopeMap = store[scope] ?? {};
  const todayList = Array.isArray(scopeMap[dateKey]) ? scopeMap[dateKey] : [];
  const solvedToday = todayList.length;
  const progressRatio = Math.min(1, solvedToday / DAILY_GOAL_TARGET);
  const progressPct = Math.min(100, (solvedToday / DAILY_GOAL_TARGET) * 100);
  const activeStageIndex = getDailyStageIndex(solvedToday);
  const streakDays = computeStreakDays(scopeMap, now);
  const goalDaysCompleted = Object.values(scopeMap).filter(
    (ids) => Array.isArray(ids) && ids.length >= DAILY_GOAL_TARGET,
  ).length;

  return {
    dateKey,
    solvedToday,
    target: DAILY_GOAL_TARGET,
    progressRatio,
    progressPct,
    activeStageIndex,
    streakDays,
    goalDaysCompleted,
  };
}
