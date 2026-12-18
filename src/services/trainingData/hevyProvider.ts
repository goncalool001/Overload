import { dedupeImport } from '@/services/importExport/hevyCsv';
import { syncHevy } from '@/services/sync/hevySync';
import { hevyClient } from '@/services/trainingData/hevyClient';
import { readImported } from '@/services/trainingData/localWorkouts';
import { localSyncStore } from '@/services/trainingData/localSyncStore';
import { loadMuscleMap } from '@/services/trainingData/templates';
import type { TrainingDataService } from '@/services/trainingData/TrainingDataService';

const SYNCED_AT = 'overload-hevy-synced-at';

/**
 * Live mode: every load brings the stored workouts up to date with Hevy
 * first. If Hevy cannot be reached the app carries on with what it has and
 * says how old that is.
 */
export const hevyProvider: TrainingDataService = {
  async load() {
    let error: string | null = null;
    try {
      await syncHevy(hevyClient, localSyncStore, new Date().toISOString());
      localStorage.setItem(SYNCED_AT, new Date().toISOString());
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    const synced = localSyncStore.all();
    // A CSV imported earlier fills in whatever Hevy does not have, never duplicates it.
    const workouts = [...synced, ...dedupeImport(synced, readImported()).fresh].sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time));
    const muscles = await loadMuscleMap().catch(() => ({}));
    return { workouts, muscles, asOf: null, sync: { at: localStorage.getItem(SYNCED_AT), error } };
  },
};
