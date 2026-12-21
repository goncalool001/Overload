import { syncHevy, type SyncStore } from '../../../api/_sync';
import { dedupeImport } from '@/services/importExport/hevyCsv';
import { fetchWeighIns, hevyClient } from '@/services/trainingData/hevyClient';
import { readImported } from '@/services/trainingData/localWorkouts';
import { loadTemplates } from '@/services/trainingData/templates';
import type { WeighIn } from '@/services/calc/bodyWeight';
import type { TrainingDataService } from '@/services/trainingData/TrainingDataService';
import type { RawWorkout } from '@/types/training';

const WEIGH_INS = 'overload-weigh-ins';
const WEIGH_INS_MAX_AGE = 6 * 3_600_000;

function readWeighIns(): { at: number; list: WeighIn[] } | null {
  try {
    return JSON.parse(localStorage.getItem(WEIGH_INS) ?? 'null') as { at: number; list: WeighIn[] } | null;
  } catch {
    return null;
  }
}

// shortcut: weigh-ins are cached in the browser for 6 hours, not stored in Firestore; store them there if another device or the cron needs them.
async function loadWeighIns(now = Date.now()): Promise<WeighIn[]> {
  const cached = readWeighIns();
  if (cached && now - cached.at < WEIGH_INS_MAX_AGE) return cached.list;
  try {
    const list = await fetchWeighIns();
    localStorage.setItem(WEIGH_INS, JSON.stringify({ at: now, list }));
    return list;
  } catch (error) {
    if (cached) return cached.list;
    throw error;
  }
}

/** Where synced workouts live: Firestore once signed in, this browser otherwise. `cached` may answer from the device's copy. */
export type WorkoutStore = SyncStore & {
  getState(cached?: boolean): ReturnType<SyncStore['getState']>;
  all(cached?: boolean): Promise<RawWorkout[]>;
};

/**
 * Live mode: `load` shows what is stored straight away, `sync` brings it up
 * to date with Hevy afterwards. If Hevy cannot be reached the app carries on
 * with what it has and says how old that is.
 */
export const hevyProvider = (store: WorkoutStore): TrainingDataService => ({
  async load(cached = false) {
    const [synced, state] = await Promise.all([store.all(cached), store.getState(cached)]);
    // A CSV imported earlier fills in whatever Hevy does not have, never duplicates it.
    const workouts = [...synced, ...dedupeImport(synced, readImported()).fresh].sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time));
    const [{ muscles, images }, weighIns] = await Promise.all([
      loadTemplates().catch(() => ({ muscles: {}, images: {} })),
      loadWeighIns().catch(() => []),
    ]);
    return { workouts, muscles, images, weighIns, asOf: null, syncedAt: state.lastSyncAt };
  },
  async sync() {
    try {
      await syncHevy(hevyClient, store, new Date().toISOString());
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    }
  },
});
