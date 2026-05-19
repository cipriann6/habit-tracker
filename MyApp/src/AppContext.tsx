import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AppState as RNAppState } from 'react-native';
import { Habit } from './types';
import { loadState, saveState, AppState } from './storage';
import { setDevDateOffset } from './utils';
import { useAuth } from './AuthContext';
import { fetchAllUserData, fetchSettings, pushHabits, pushSettings } from './lib/database';
import { getCachedNudge, refreshCoachingNudge } from './lib/aiCoach';
import { scheduleCoachingNotification, showNudgeToast } from './notifications';

interface AppContextType {
  habits: Habit[];
  notificationsEnabled: boolean;
  morningTime: string;
  eveningTime: string;
  hasSeenOnboarding: boolean;
  isDarkMode: boolean;
  loaded: boolean;
  devOffset: number;
  saveHabits: (habits: Habit[]) => void;
  saveSettings: (
    patch: Partial<Pick<AppState, 'notificationsEnabled' | 'morningTime' | 'eveningTime'>>,
  ) => void;
  toggleDarkMode: () => void;
  markOnboardingDone: () => void;
  setDevOffset: (days: number) => void;
  resetAllData: () => void;
}

const AppContext = createContext<AppContextType>(null!);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<AppState & { loaded: boolean; devOffset: number }>({
    habits: [],
    notificationsEnabled: false,
    morningTime: '08:00',
    eveningTime: '20:00',
    hasSeenOnboarding: false,
    darkMode: false,
    loaded: false,
    devOffset: 0,
  });

  // Tracks which user ID we last synced for, so we only sync on actual user change.
  const prevUserIdRef = useRef<string | null>(null);

  // Load from local storage on mount (instant — no network).
  useEffect(() => {
    loadState().then(s => setState(prev => ({ ...prev, ...s, loaded: true })));
  }, []);

  // Sync with Supabase when the user logs in or when local data finishes loading.
  // Strategy:
  //   - If cloud has no habits but local does → first sign-up, upload local data.
  //   - Otherwise → cloud is source of truth; apply cloud data locally.
  useEffect(() => {
    if (!state.loaded) return;
    const userId = user?.id ?? null;
    if (userId === prevUserIdRef.current) return;
    prevUserIdRef.current = userId;
    if (!userId) return;

    (async () => {
      try {
        const [{ habits: cloudHabits }, cloudSettings] = await Promise.all([
          fetchAllUserData(userId),
          fetchSettings(userId),
        ]);

        if (cloudHabits.length === 0 && state.habits.length > 0) {
          // First sign-up with pre-existing local habits — upload them.
          await pushHabits(state.habits, userId);
          await pushSettings(userId, {
            notificationsEnabled: state.notificationsEnabled,
            morningTime: state.morningTime,
            eveningTime: state.eveningTime,
            darkMode: state.darkMode,
          });
        } else {
          // Normal login — apply cloud data and persist locally.
          setState(prev => {
            const next = {
              ...prev,
              habits: cloudHabits,
              ...(cloudSettings
                ? {
                    notificationsEnabled: cloudSettings.notifications_enabled,
                    morningTime: cloudSettings.morning_time,
                    eveningTime: cloudSettings.evening_time,
                    darkMode: cloudSettings.dark_mode,
                  }
                : {}),
            };
            saveState({
              habits: next.habits,
              notificationsEnabled: next.notificationsEnabled,
              morningTime: next.morningTime,
              eveningTime: next.eveningTime,
              hasSeenOnboarding: next.hasSeenOnboarding,
              darkMode: next.darkMode,
            });
            return next;
          });
        }
      } catch (err) {
        if (__DEV__) console.log('[sync] Cloud sync failed, using local data:', err);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.loaded, user?.id]);

  // Preload coaching nudge when user is present. Runs on login and on every foreground event.
  // Stale-while-revalidate: if local cache is < 2h old, skip the network call.
  useEffect(() => {
    if (!state.loaded || !user?.id) return;

    async function preload() {
      try {
        const cached = await getCachedNudge();
        if (!cached || !cached.fresh) {
          const msg = await refreshCoachingNudge();
          await showNudgeToast(msg);
        }
        await scheduleCoachingNotification();
      } catch {
        // Coaching is a non-critical feature — never crash the app over it
      }
    }

    preload();

    const sub = RNAppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') preload();
    });
    return () => sub.remove();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.loaded, user?.id]);

  const persist = useCallback((next: AppState) => {
    saveState({
      habits: next.habits,
      notificationsEnabled: next.notificationsEnabled,
      morningTime: next.morningTime,
      eveningTime: next.eveningTime,
      hasSeenOnboarding: next.hasSeenOnboarding,
      darkMode: next.darkMode,
    });
  }, []);

  const saveHabits = useCallback(
    (habits: Habit[]) => {
      setState(prev => {
        const next = { ...prev, habits };
        persist(next);
        return next;
      });
      // Fire-and-forget cloud push after local write succeeds.
      if (user?.id) {
        pushHabits(habits, user.id).catch(() => {});
      }
    },
    [persist, user?.id],
  );

  const saveSettings = useCallback(
    (patch: Partial<Pick<AppState, 'notificationsEnabled' | 'morningTime' | 'eveningTime'>>) => {
      setState(prev => {
        const next = { ...prev, ...patch };
        persist(next);
        if (user?.id) {
          pushSettings(user.id, {
            notificationsEnabled: next.notificationsEnabled,
            morningTime: next.morningTime,
            eveningTime: next.eveningTime,
            darkMode: next.darkMode,
          }).catch(() => {});
        }
        return next;
      });
    },
    [persist, user?.id],
  );

  const toggleDarkMode = useCallback(() => {
    setState(prev => {
      const next = { ...prev, darkMode: !prev.darkMode };
      persist(next);
      if (user?.id) {
        pushSettings(user.id, {
          notificationsEnabled: next.notificationsEnabled,
          morningTime: next.morningTime,
          eveningTime: next.eveningTime,
          darkMode: next.darkMode,
        }).catch(() => {});
      }
      return next;
    });
  }, [persist, user?.id]);

  const markOnboardingDone = useCallback(() => {
    setState(prev => {
      const next = { ...prev, hasSeenOnboarding: true };
      persist(next);
      return next;
    });
  }, [persist]);

  const setDevOffset = useCallback((days: number) => {
    setDevDateOffset(days);
    setState(prev => ({ ...prev, devOffset: days }));
  }, []);

  const resetAllData = useCallback(() => {
    setDevDateOffset(0);
    setState(prev => {
      const next: AppState & { loaded: boolean; devOffset: number } = {
        ...prev,
        habits: [],
        notificationsEnabled: false,
        hasSeenOnboarding: false,
        devOffset: 0,
      };
      persist(next);
      return next;
    });
  }, [persist]);

  return (
    <AppContext.Provider
      value={{
        habits: state.habits,
        notificationsEnabled: state.notificationsEnabled,
        morningTime: state.morningTime,
        eveningTime: state.eveningTime,
        hasSeenOnboarding: state.hasSeenOnboarding,
        isDarkMode: state.darkMode,
        loaded: state.loaded,
        devOffset: state.devOffset,
        saveHabits,
        saveSettings,
        toggleDarkMode,
        markOnboardingDone,
        setDevOffset,
        resetAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
