import type { RawWorkout } from '@/types/training';

/** A workout exactly as the Hevy API returns it. Nullable where Hevy sends null. */
export interface HevyWorkout extends Omit<RawWorkout, 'description' | 'exercises'> {
  description: string | null;
  updated_at: string;
  created_at: string;
  exercises: (Omit<RawWorkout['exercises'][number], 'notes'> & { notes: string | null })[];
}

/** GET /v1/workouts/events: what changed since a moment, newest first. */
export type HevyEvent = { type: 'updated'; workout: HevyWorkout } | { type: 'deleted'; id: string; deleted_at: string };

export interface HevyWorkoutsPage {
  page: number;
  page_count: number;
  workouts: HevyWorkout[];
}

export interface HevyEventsPage {
  page: number;
  page_count: number;
  events: HevyEvent[];
}

export interface HevyTemplate {
  id: string;
  title: string;
  type: string;
  primary_muscle_group: string;
  secondary_muscle_groups: string[];
  equipment: string | null;
  is_custom: boolean;
  /** Hevy's still image of the exercise (a JPG on Hevy's own storage); absent on custom exercises. */
  thumbnail_url?: string | null;
}

export interface HevyTemplatesPage {
  page: number;
  page_count: number;
  exercise_templates: HevyTemplate[];
}
