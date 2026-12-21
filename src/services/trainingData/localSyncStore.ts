import { EMPTY_SYNC_STATE, toRawWorkout, type SyncState } from '../../../api/_sync';
import type { WorkoutStore } from '@/services/trainingData/hevyProvider';
import type { RawWorkout } from '@/types/training';

const STATE = 'overload-hevy-state';
const WORKOUTS = 'overload-hevy-workouts';

function read<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? fallback;
  } catch {
    return fallback;
  }
}

const readWorkouts = () => read<Record<string, RawWorkout>>(WORKOUTS, {});

/** Hevy without Firebase: synced workouts kept in this browser, slimmed to what the app models. */
export const localSyncStore: WorkoutStore = {
  getState: async () => ({ ...EMPTY_SYNC_STATE, ...read<Partial<SyncState>>(STATE, {}) }),
  setState: async (state) => localStorage.setItem(STATE, JSON.stringify(state)),
  ids: async () => Object.keys(readWorkouts()),
  async upsert(workouts) {
    if (!workouts.length) return;
    const stored = readWorkouts();
    for (const w of workouts) stored[w.id] = toRawWorkout(w);
    localStorage.setItem(WORKOUTS, JSON.stringify(stored));
  },
  async remove(ids) {
    if (!ids.length) return;
    const stored = readWorkouts();
    for (const id of ids) delete stored[id];
    localStorage.setItem(WORKOUTS, JSON.stringify(stored));
  },
  all: async () => Object.values(readWorkouts()),
};
