import type { MuscleMap } from '@/services/calc/muscles';
import type { RawWorkout } from '@/types/training';

export interface TrainingData {
  workouts: RawWorkout[];
  muscles: MuscleMap;
  /**
   * Day the data is frozen at, or null when it is live. The demo export does
   * not grow, so its figures are as of its last workout instead of today.
   */
  asOf: string | null;
  /** Live mode only: when Hevy was last read successfully, and why the latest attempt failed, if it did. */
  sync?: { at: string | null; error: string | null };
}

/** Where raw workouts come from: the demo CSV, or Hevy through our /api proxy. */
export interface TrainingDataService {
  load(): Promise<TrainingData>;
}
