import type { RawWorkout } from '@/types/training';

const KEY = 'overload-imported';

// shortcut: imported workouts live in localStorage (about 5 MB, a few years of training). Phase 2 stores them in Firestore.
export function readImported(): RawWorkout[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(stored) ? (stored as RawWorkout[]) : [];
  } catch {
    return [];
  }
}

/** Throws when the browser's storage is full: the caller tells the user. */
export function writeImported(workouts: RawWorkout[]): void {
  if (workouts.length) localStorage.setItem(KEY, JSON.stringify(workouts));
  else localStorage.removeItem(KEY);
}
