import { syncHevy, type SyncStore } from '../../../api/_sync';
import { dedupeImport } from '@/services/importExport/hevyCsv';
import { hevyClient } from '@/services/trainingData/hevyClient';
import { readImported } from '@/services/trainingData/localWorkouts';
import { loadMuscleMap } from '@/services/trainingData/templates';
import type { TrainingDataService } from '@/services/trainingData/TrainingDataService';
import type { RawWorkout } from '@/types/training';

/** Where synced workouts live: Firestore once signed in, this browser otherwise. */
export type WorkoutStore = SyncStore & { all(): Promise<RawWorkout[]> };

/**
 * Live mode: every load brings the stored workouts up to date with Hevy
 * first. If Hevy cannot be reached the app carries on with what it has and
 * says how old that is.
 */
export const hevyProvider = (store: WorkoutStore): TrainingDataService => ({
  async load() {
    let error: string | null = null;
    try {
      await syncHevy(hevyClient, store, new Date().toISOString());
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    const [synced, state] = await Promise.all([store.all(), store.getState()]);
    // A CSV imported earlier fills in whatever Hevy does not have, never duplicates it.
    const workouts = [...synced, ...dedupeImport(synced, readImported()).fresh].sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time));
    const muscles = await loadMuscleMap().catch(() => ({}));
    return { workouts, muscles, asOf: null, sync: { at: state.lastSyncAt, error } };
  },
});
