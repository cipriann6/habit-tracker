import { supabase } from './supabase';
import type { Habit } from '../types';

// ---------------------------------------------------------------------------
// Habits
// ---------------------------------------------------------------------------

export async function fetchAllUserData(userId: string): Promise<{ habits: Habit[] }> {
  const [habitsRes, completionsRes] = await Promise.all([
    supabase.from('habits').select('*').eq('user_id', userId).is('deleted_at', null),
    supabase.from('habit_completions').select('*').eq('user_id', userId),
  ]);

  if (habitsRes.error) throw habitsRes.error;
  if (completionsRes.error) throw completionsRes.error;

  const habits: Habit[] = (habitsRes.data ?? []).map((row: any) => ({
    id: row.id,
    name: row.name,
    emoji: row.emoji,
    color: row.color,
    type: row.type,
    targetCount: row.target_count,
    completions: (completionsRes.data ?? [])
      .filter((c: any) => c.habit_id === row.id)
      .map((c: any) => ({ date: c.date, count: c.count })),
    createdAt: row.created_at,
    challengeDays: row.challenge_days,
    challengeStartDate: row.challenge_start_date,
    notificationTime: row.notification_time,
  }));

  return { habits };
}

export async function pushHabits(habits: Habit[], userId: string): Promise<void> {
  if (habits.length === 0) return;

  const habitRows = habits.map(h => ({
    id: h.id,
    user_id: userId,
    name: h.name,
    emoji: h.emoji,
    color: h.color,
    type: h.type,
    target_count: h.targetCount,
    created_at: h.createdAt,
    challenge_days: h.challengeDays,
    challenge_start_date: h.challengeStartDate,
    notification_time: h.notificationTime,
    updated_at: new Date().toISOString(),
  }));

  const { error: habitsErr } = await supabase
    .from('habits')
    .upsert(habitRows, { onConflict: 'id' });
  if (habitsErr) throw habitsErr;

  const completionRows = habits.flatMap(h =>
    h.completions.map(c => ({
      habit_id: h.id,
      user_id: userId,
      date: c.date,
      count: c.count,
    })),
  );

  if (completionRows.length > 0) {
    const { error: compErr } = await supabase
      .from('habit_completions')
      .upsert(completionRows, { onConflict: 'habit_id,date' });
    if (compErr) throw compErr;
  }
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export async function fetchSettings(userId: string): Promise<{
  notifications_enabled: boolean;
  morning_time: string;
  evening_time: string;
  dark_mode: boolean;
} | null> {
  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .single();
  // PGRST116 = no rows found, which is fine for a new user
  if (error && error.code !== 'PGRST116') throw error;
  return data ?? null;
}

export async function pushSettings(
  userId: string,
  settings: {
    notificationsEnabled: boolean;
    morningTime: string;
    eveningTime: string;
    darkMode: boolean;
  },
): Promise<void> {
  const { error } = await supabase.from('user_settings').upsert({
    user_id: userId,
    notifications_enabled: settings.notificationsEnabled,
    morning_time: settings.morningTime,
    evening_time: settings.eveningTime,
    dark_mode: settings.darkMode,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
