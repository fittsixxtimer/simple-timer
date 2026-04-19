import { useCallback, useEffect, useState } from 'react';

export interface WorkoutSession {
  id: string;
  date: string; // ISO timestamp
  totalTimeSec: number;
  sets: number;
  reps: number;
  countdown: number;
  concentric: number;
  eccentric: number;
  rest: number;
  completedSets: number; // for partial completion
  completed: boolean; // true if reached final set
}

const STORAGE_KEY = 'tempoTrainer.history.v1';

function loadHistory(): WorkoutSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s) => s && typeof s.id === 'string' && typeof s.date === 'string');
  } catch {
    return [];
  }
}

function saveHistory(history: WorkoutSession[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // ignore quota errors
  }
}

/**
 * Calculate the current weekly streak: number of consecutive ISO weeks
 * (including the current week) that contain at least one completed workout.
 */
export function calculateWeeklyStreak(history: WorkoutSession[]): number {
  const completed = history.filter((s) => s.completed);
  if (completed.length === 0) return 0;

  const weekKey = (d: Date) => {
    // Monday-start week key: YYYY-Www
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const weekNum = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    return `${date.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
  };

  const weeksWithWorkouts = new Set(
    completed.map((s) => weekKey(new Date(s.date)))
  );

  let streak = 0;
  const cursor = new Date();
  // Walk back week by week
  while (true) {
    const key = weekKey(cursor);
    if (weeksWithWorkouts.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 7);
    } else {
      // Allow current week to be empty without breaking streak if we haven't started yet
      if (streak === 0) {
        const lastWeekCursor = new Date();
        lastWeekCursor.setDate(lastWeekCursor.getDate() - 7);
        if (weeksWithWorkouts.has(weekKey(lastWeekCursor))) {
          cursor.setDate(cursor.getDate() - 7);
          continue;
        }
      }
      break;
    }
  }
  return streak;
}

export function useWorkoutHistory() {
  const [history, setHistory] = useState<WorkoutSession[]>(() => loadHistory());

  // Sync across tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setHistory(loadHistory());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addSession = useCallback((session: Omit<WorkoutSession, 'id' | 'date'> & { date?: string }) => {
    setHistory((prev) => {
      const entry: WorkoutSession = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        date: session.date ?? new Date().toISOString(),
        totalTimeSec: session.totalTimeSec,
        sets: session.sets,
        reps: session.reps,
        countdown: session.countdown,
        concentric: session.concentric,
        eccentric: session.eccentric,
        rest: session.rest,
        completedSets: session.completedSets,
        completed: session.completed,
      };
      const next = [entry, ...prev].slice(0, 200); // cap at 200
      saveHistory(next);
      return next;
    });
  }, []);

  const removeSession = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveHistory(next);
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
  }, []);

  return { history, addSession, removeSession, clearHistory };
}
