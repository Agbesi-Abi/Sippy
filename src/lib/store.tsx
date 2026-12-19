import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { dayKey } from './dates';
import type { Unit } from './units';

export type Entry = { id: string; ml: number; at: number };

export type Settings = {
  goalMl: number;
  unit: Unit;
  remindersOn: boolean;
  reminderEveryHours: number; // 1, 2 or 3
  wakeHour: number; // 0-23
  sleepHour: number; // 0-23
};

export type State = {
  loaded: boolean;
  settings: Settings;
  logs: Record<string, Entry[]>; // dayKey -> entries
  celebratedDay: string | null; // last day the "goal reached" sheet was shown
  statsUnlockedUntil: number; // ms timestamp; 30-day stats unlocked by a rewarded ad
};

const STORAGE_KEY = 'sippy:v1';

export const DEFAULT_SETTINGS: Settings = {
  goalMl: 2000,
  unit: 'ml',
  remindersOn: false,
  reminderEveryHours: 2,
  wakeHour: 8,
  sleepHour: 21,
};

const initialState: State = {
  loaded: false,
  settings: DEFAULT_SETTINGS,
  logs: {},
  celebratedDay: null,
  statsUnlockedUntil: 0,
};

type Action =
  | { type: 'hydrate'; state: Partial<State> }
  | { type: 'add'; ml: number }
  | { type: 'remove'; day: string; id: string }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'celebrated'; day: string }
  | { type: 'unlockStats'; until: number }
  | { type: 'reset' };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate':
      return {
        ...state,
        ...action.state,
        settings: { ...DEFAULT_SETTINGS, ...(action.state.settings ?? {}) },
        loaded: true,
      };
    case 'add': {
      const day = dayKey();
      const entry: Entry = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, ml: action.ml, at: Date.now() };
      return { ...state, logs: { ...state.logs, [day]: [...(state.logs[day] ?? []), entry] } };
    }
    case 'remove': {
      const list = (state.logs[action.day] ?? []).filter((e) => e.id !== action.id);
      return { ...state, logs: { ...state.logs, [action.day]: list } };
    }
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'celebrated':
      return { ...state, celebratedDay: action.day };
    case 'unlockStats':
      return { ...state, statsUnlockedUntil: action.until };
    case 'reset':
      return { ...initialState, loaded: true };
  }
}

type Store = {
  state: State;
  addDrink: (ml: number) => void;
  removeDrink: (day: string, id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  markCelebrated: (day: string) => void;
  unlockStats: (hours: number) => void;
  resetAll: () => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load saved data once.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => dispatch({ type: 'hydrate', state: raw ? JSON.parse(raw) : {} }))
      .catch(() => dispatch({ type: 'hydrate', state: {} }));
  }, []);

  // Save (debounced) whenever state changes after loading.
  useEffect(() => {
    if (!state.loaded) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const { loaded, ...persist } = state;
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(persist)).catch(() => {});
    }, 300);
  }, [state]);

  const addDrink = useCallback((ml: number) => dispatch({ type: 'add', ml }), []);
  const removeDrink = useCallback((day: string, id: string) => dispatch({ type: 'remove', day, id }), []);
  const updateSettings = useCallback((patch: Partial<Settings>) => dispatch({ type: 'settings', patch }), []);
  const markCelebrated = useCallback((day: string) => dispatch({ type: 'celebrated', day }), []);
  const unlockStats = useCallback(
    (hours: number) => dispatch({ type: 'unlockStats', until: Date.now() + hours * 3600_000 }),
    [],
  );
  const resetAll = useCallback(() => dispatch({ type: 'reset' }), []);

  const value = useMemo(
    () => ({ state, addDrink, removeDrink, updateSettings, markCelebrated, unlockStats, resetAll }),
    [state, addDrink, removeDrink, updateSettings, markCelebrated, unlockStats, resetAll],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function totalFor(logs: Record<string, Entry[]>, day: string): number {
  return (logs[day] ?? []).reduce((sum, e) => sum + e.ml, 0);
}

/** Consecutive days (ending today, or yesterday if today isn't done yet) that hit the goal. */
export function currentStreak(logs: Record<string, Entry[]>, goalMl: number): number {
  let streak = 0;
  const d = new Date();
  if (totalFor(logs, dayKey(d)) < goalMl) d.setDate(d.getDate() - 1);
  while (totalFor(logs, dayKey(d)) >= goalMl) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
