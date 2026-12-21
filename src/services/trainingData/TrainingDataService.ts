import type { WeighIn } from '@/services/calc/bodyWeight';
import type { MuscleMap } from '@/services/calc/muscles';
import type { RawWorkout } from '@/types/training';

export interface TrainingData {
  workouts: RawWorkout[];
  muscles: MuscleMap;
  /** Exercise title → still image, when the source has them (Hevy's templates). */
  images?: Record<string, string>;
  /** Weigh-ins, oldest first, when the source has them (Hevy's body measurements). */
  weighIns?: WeighIn[];
  /**
   * Day the data is frozen at, or null when it is live. The demo export does
   * not grow, so its figures are as of its last workout instead of today.
   */
  asOf: string | null;
  /** Live mode only: when a sync with Hevy last finished. */
  syncedAt?: string | null;
}

/** Where raw workouts come from: the demo CSV, or Hevy through our /api proxy. */
export interface TrainingDataService {
  /** What is stored now, without waiting for Hevy. `cached` may answer from this device's copy. */
  load(cached?: boolean): Promise<TrainingData>;
  /** Brings the store up to date with Hevy; resolves with the error, or null. Absent in demo mode. */
  sync?(): Promise<string | null>;
}
