import type { RawWorkout } from '@/types/training';

const KEY = 'overload-imported';

// shortcut: CSV imports stay in this browser (about 5 MB), also when signed in; move them to Firestore if the CSV is ever used beside the API.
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
