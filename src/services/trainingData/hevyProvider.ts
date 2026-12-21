import { syncHevy, type SyncStore } from '../../../api/_sync';
import { dedupeImport } from '@/services/importExport/hevyCsv';
import { hevyClient } from '@/services/trainingData/hevyClient';
import { readImported } from '@/services/trainingData/localWorkouts';
import { loadTemplates } from '@/services/trainingData/templates';
import type { TrainingDataService } from '@/services/trainingData/TrainingDataService';
import type { RawWorkout } from '@/types/training';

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
    const { muscles, images } = await loadTemplates().catch(() => ({ muscles: {}, images: {} }));
    return { workouts, muscles, images, asOf: null, syncedAt: state.lastSyncAt };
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
