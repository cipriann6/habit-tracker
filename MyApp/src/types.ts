export type HabitType = 'daily' | 'volume';

export interface HabitCompletion {
  date: string;  // YYYY-MM-DD
  count: number;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: string;
  type: HabitType;
  targetCount: number;
  completions: HabitCompletion[];
  createdAt: string;
  challengeDays: number | null;
  challengeStartDate: string | null;
  notificationTime: string | null; // "HH:MM" custom per-habit reminder, null = none
}

export type RootStackParamList = {
  Auth: undefined;
  Onboarding: undefined;
  HabitPicker: undefined;
  Main: undefined;
  AddHabit: undefined;
};

export type TabParamList = {
  Today: undefined;
  Stats: undefined;
  Log: undefined;
  Motivation: undefined;
  Settings: undefined;
};
