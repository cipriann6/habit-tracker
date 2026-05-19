import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase';

export const COACHING_NUDGE_CACHE_KEY = '@aicoach_nudge';
const NUDGE_TTL_MS = 2 * 60 * 60 * 1000; // 2-hour local cache

interface NudgeCache {
  message: string;
  ts: number;
}

async function callEdgeFunction(
  type: 'nudge' | 'reflection',
  period?: 'week' | 'month',
  force?: boolean,
): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Not signed in');

  const res = await fetch(`${SUPABASE_URL}/functions/v1/ai-coach`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`,
      'apikey': SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ type, period, force }),
  });

  const result = await res.json();
  if (!res.ok) throw new Error(result.error ?? `HTTP ${res.status}`);
  if (!result.message) throw new Error('Empty response');
  return result.message as string;
}

export async function getCachedNudge(): Promise<{ message: string; fresh: boolean } | null> {
  try {
    const raw = await AsyncStorage.getItem(COACHING_NUDGE_CACHE_KEY);
    if (!raw) return null;
    const { message, ts }: NudgeCache = JSON.parse(raw);
    return { message, fresh: Date.now() - ts < NUDGE_TTL_MS };
  } catch {
    return null;
  }
}

export async function refreshCoachingNudge(): Promise<string> {
  const message = await callEdgeFunction('nudge');
  await AsyncStorage.setItem(COACHING_NUDGE_CACHE_KEY, JSON.stringify({ message, ts: Date.now() }));
  return message;
}

export async function forceRefreshNudge(): Promise<string> {
  const message = await callEdgeFunction('nudge', undefined, true);
  await AsyncStorage.setItem(COACHING_NUDGE_CACHE_KEY, JSON.stringify({ message, ts: Date.now() }));
  return message;
}

export async function clearCoachingCache(): Promise<void> {
  await AsyncStorage.removeItem(COACHING_NUDGE_CACHE_KEY);
}

export function getReflectionSummary(period: 'week' | 'month', force = false): Promise<string> {
  return callEdgeFunction('reflection', period, force);
}
