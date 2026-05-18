import { Habit, HabitCompletion } from './types';

// Dev-only date offset — module-level so all callers pick it up without prop drilling
let _devDateOffset = 0;

export function setDevDateOffset(days: number): void {
  _devDateOffset = days;
}

export function getDevDateOffset(): number {
  return _devDateOffset;
}

/** Returns a fresh Date representing "today" (respects dev offset). */
export function getToday(): Date {
  const d = new Date();
  if (_devDateOffset !== 0) d.setDate(d.getDate() + _devDateOffset);
  return d;
}

export function todayStr(): string {
  return toDateStr(getToday());
}

export function toDateStr(d: Date): string {
  // Use LOCAL date components — toISOString() returns UTC which shifts the date for
  // timezones east of UTC (e.g. Romania UTC+3) and breaks date comparisons.
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCompletionCount(habit: Habit, date: string): number {
  return habit.completions.find(c => c.date === date)?.count ?? 0;
}

export function isHabitDoneOnDate(habit: Habit, date: string): boolean {
  return getCompletionCount(habit, date) >= habit.targetCount;
}

export function isHabitDoneToday(habit: Habit): boolean {
  return isHabitDoneOnDate(habit, todayStr());
}

export function streakCount(habit: Habit): number {
  let count = 0;
  const d = getToday();
  while (true) {
    const key = toDateStr(d);
    if (!isHabitDoneOnDate(habit, key)) break;
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

export function updateCompletion(
  completions: HabitCompletion[],
  date: string,
  count: number,
): HabitCompletion[] {
  if (count === 0) return completions.filter(c => c.date !== date);
  const idx = completions.findIndex(c => c.date === date);
  if (idx >= 0) {
    const next = [...completions];
    next[idx] = { date, count };
    return next;
  }
  return [...completions, { date, count }];
}

export interface ChallengeStatus {
  day: number;
  total: number;
  completedDays: number;
  isComplete: boolean;
  isExpired: boolean;
}

export function getChallengeStatus(habit: Habit): ChallengeStatus | null {
  if (!habit.challengeDays || !habit.challengeStartDate) return null;

  const start = new Date(habit.challengeStartDate + 'T00:00:00');
  const today = getToday();
  today.setHours(0, 0, 0, 0);

  const daysPassed = Math.floor((today.getTime() - start.getTime()) / 86400000);
  const currentDay = daysPassed + 1;

  let completedDays = 0;
  for (let i = 0; i < habit.challengeDays; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    if (isHabitDoneOnDate(habit, toDateStr(d))) completedDays++;
  }

  return {
    day: Math.min(currentDay, habit.challengeDays),
    total: habit.challengeDays,
    completedDays,
    isComplete: completedDays === habit.challengeDays,
    isExpired: currentDay > habit.challengeDays && completedDays < habit.challengeDays,
  };
}

export interface WeekDay {
  date: string;
  label: string;
  pct: number;
  done: number;
  total: number;
}

export function getWeeklyStats(habits: Habit[]): WeekDay[] {
  const days: WeekDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = getToday();
    d.setDate(d.getDate() - i);
    const date = toDateStr(d);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1);
    const done = habits.filter(h => isHabitDoneOnDate(h, date)).length;
    const total = habits.length;
    const pct = total === 0 ? 0 : done / total;
    days.push({ date, label, pct, done, total });
  }
  return days;
}

export function formatDateLabel(isoDate: string): string {
  const today = todayStr();
  const yest = getToday();
  yest.setDate(yest.getDate() - 1);
  const yesterday = toDateStr(yest);

  if (isoDate === today) return 'Today';
  if (isoDate === yesterday) return 'Yesterday';
  const d = new Date(isoDate + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

export function getAllActivityDates(habits: Habit[]): string[] {
  const set = new Set<string>();
  habits.forEach(h => h.completions.forEach(c => set.add(c.date)));
  set.add(todayStr());
  return Array.from(set).sort().reverse();
}

export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const period = h < 12 ? 'AM' : 'PM';
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour12}:${m.toString().padStart(2, '0')} ${period}`;
}

export function totalCompletionCount(habits: Habit[]): number {
  return habits.reduce(
    (sum, h) => sum + h.completions.reduce((s, c) => s + c.count, 0),
    0,
  );
}
