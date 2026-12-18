/**
 * Raw training data, in the shape the Hevy API returns it (snake_case kept).
 * This is the only thing that gets stored; everything else is derived.
 */
export type SetType = 'normal' | 'warmup' | 'dropset' | 'failure';

export interface RawSet {
  index: number;
  type: SetType;
  weight_kg: number | null;
  reps: number | null;
  distance_meters: number | null;
  duration_seconds: number | null;
  /** Null when not logged. Never treat a missing RPE as 0. */
  rpe: number | null;
}

export interface RawExercise {
  index: number;
  title: string;
  notes: string;
  /** Null for CSV imports: the export has no template ids. */
  exercise_template_id: string | null;
  superset_id: number | null;
  sets: RawSet[];
}

export interface RawWorkout {
  id: string;
  title: string;
  description: string;
  /** ISO 8601. CSV imports carry no offset (local wall-clock time). */
  start_time: string;
  end_time: string;
  exercises: RawExercise[];
}
