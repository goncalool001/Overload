import { toRawWorkout, type SyncState, type SyncStore } from '@/services/sync/hevySync';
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

// shortcut: synced workouts live in localStorage, slimmed to what the app models. Phase 2b stores the raw ones in Firestore (workouts/{uid}/items).
export const localSyncStore: SyncStore & { all(): RawWorkout[] } = {
  getState: async () => read<SyncState>(STATE, { lastEventAt: null, lastFullSyncAt: null }),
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
  all: () => Object.values(readWorkouts()),
};
