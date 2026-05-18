import AsyncStorage from '@react-native-async-storage/async-storage';
import { Habit } from './types';

const KEY_V2 = 'appstate_v2';
const KEY_V1 = 'habits_v1';

export interface AppState {
  habits: Habit[];
  notificationsEnabled: boolean;
  morningTime: string;
  eveningTime: string;
  hasSeenOnboarding: boolean;
  darkMode: boolean;
}

const DEFAULT: AppState = {
  habits: [],
  notificationsEnabled: false,
  morningTime: '08:00',
  eveningTime: '20:00',
  hasSeenOnboarding: false,
  darkMode: false,
};

function normalizeHabit(h: any): Habit {
  return {
    id: h.id ?? String(Date.now()),
    name: h.name ?? '',
    emoji: h.emoji ?? '⭐',
    color: h.color ?? '#6C63FF',
    type: h.type ?? 'daily',
    targetCount: h.targetCount ?? 1,
    completions: h.completions ?? [],
    createdAt: h.createdAt ?? new Date().toISOString(),
    challengeDays: h.challengeDays ?? null,
    challengeStartDate: h.challengeStartDate ?? null,
    notificationTime: h.notificationTime ?? null,
  };
}

async function migrateFromV1(): Promise<Habit[] | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY_V1);
    if (!raw) return null;
    const old: Array<{ id: string; name: string; completedDates: string[] }> = JSON.parse(raw);
    return old.map(h =>
      normalizeHabit({
        id: h.id,
        name: h.name,
        completions: h.completedDates.map(d => ({ date: d, count: 1 })),
        createdAt: new Date().toISOString(),
      }),
    );
  } catch {
    return null;
  }
}

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(KEY_V2);
    if (raw) {
      const parsed = JSON.parse(raw);
      const habits: Habit[] = (parsed.habits ?? []).map(normalizeHabit);
      const hasSeenOnboarding =
        parsed.hasSeenOnboarding ?? (habits.length > 0 ? true : false);
      return {
        ...DEFAULT,
        ...parsed,
        habits,
        hasSeenOnboarding,
        darkMode: parsed.darkMode ?? false,
      };
    }

    const migrated = await migrateFromV1();
    if (migrated) {
      const state: AppState = {
        ...DEFAULT,
        habits: migrated,
        hasSeenOnboarding: true,
      };
      await AsyncStorage.setItem(KEY_V2, JSON.stringify(state));
      return state;
    }
  } catch {}
  return DEFAULT;
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY_V2, JSON.stringify(state));
  } catch {}
}
