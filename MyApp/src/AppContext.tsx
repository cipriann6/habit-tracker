import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Habit } from './types';
import { loadState, saveState, AppState } from './storage';
import { setDevDateOffset } from './utils';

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

  useEffect(() => {
    loadState().then(s => setState(prev => ({ ...prev, ...s, loaded: true })));
  }, []);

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

  const saveHabits = useCallback((habits: Habit[]) => {
    setState(prev => {
      const next = { ...prev, habits };
      persist(next);
      return next;
    });
  }, [persist]);

  const saveSettings = useCallback(
    (patch: Partial<Pick<AppState, 'notificationsEnabled' | 'morningTime' | 'eveningTime'>>) => {
      setState(prev => {
        const next = { ...prev, ...patch };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const toggleDarkMode = useCallback(() => {
    setState(prev => {
      const next = { ...prev, darkMode: !prev.darkMode };
      persist(next);
      return next;
    });
  }, [persist]);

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
