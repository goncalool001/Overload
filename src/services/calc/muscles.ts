import type { RawWorkout } from '@/types/training';
import { addDays, dayOf, weekStart } from '@/utils/date';

/** Muscle groups as Hevy's exercise templates name them. */
export type HevyMuscle =
  | 'abdominals' | 'abductors' | 'adductors' | 'biceps' | 'calves' | 'cardio' | 'chest'
  | 'forearms' | 'full_body' | 'glutes' | 'hamstrings' | 'lats' | 'lower_back' | 'neck'
  | 'quadriceps' | 'shoulders' | 'traps' | 'triceps' | 'upper_back' | 'other';

export interface ExerciseMuscles {
  primary: HevyMuscle;
  secondary: HevyMuscle[];
}

/** Exercise title → muscles. Demo mode uses a fixed table; with the API it comes from the templates. */
export type MuscleMap = Record<string, ExerciseMuscles | undefined>;

/** The groups the Muscles screen shows. */
export const MUSCLE_GROUPS = [
  'shoulders', 'biceps', 'triceps', 'back', 'chest', 'quadriceps', 'forearms', 'glutes', 'hamstrings', 'calves', 'abs', 'traps',
] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];
export type MuscleSets = Record<MuscleGroup, number>;

/** Cardio, neck, full body and "other" belong to no group and are left out of every count. */
const GROUP_OF: Partial<Record<HevyMuscle, MuscleGroup>> = {
  shoulders: 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  lats: 'back',
  upper_back: 'back',
  traps: 'traps',
  lower_back: 'back',
  chest: 'chest',
  quadriceps: 'quadriceps',
  adductors: 'quadriceps',
  forearms: 'forearms',
  glutes: 'glutes',
  abductors: 'glutes',
  hamstrings: 'hamstrings',
  calves: 'calves',
  abdominals: 'abs',
};

/** Weekly sets per muscle worth aiming for; the Muscles screen shades this band. */
export const TARGET_SETS = { min: 10, max: 20 };

const LEGS: ReadonlySet<MuscleGroup> = new Set(['quadriceps', 'glutes', 'hamstrings', 'calves']);

export const groupOf = (muscle: HevyMuscle): MuscleGroup | undefined => GROUP_OF[muscle];

const zero = (): MuscleSets => Object.fromEntries(MUSCLE_GROUPS.map((g) => [g, 0])) as MuscleSets;

/** What one set is worth: 1 to the primary group, 0.5 to each secondary, never twice to the same group. */
export function setShare(muscles: ExerciseMuscles): Partial<MuscleSets> {
  const share: Partial<MuscleSets> = {};
  for (const m of muscles.secondary) {
    const g = GROUP_OF[m];
    if (g) share[g] = 0.5;
  }
  const primary = GROUP_OF[muscles.primary];
  if (primary) share[primary] = 1;
  return share;
}

export interface MuscleLoad {
  /** Effective sets per group (1 primary, 0.5 secondary). */
  sets: MuscleSets;
  /** Sets counted, split by where the primary muscle is. */
  total: number;
  upper: number;
  legs: number;
}

/**
 * Effective sets per muscle group between two days, both included.
 * Working sets and dropsets count; warm-ups do not.
 */
export function muscleLoad(workouts: RawWorkout[], map: MuscleMap, from: string, to: string): MuscleLoad {
  const load: MuscleLoad = { sets: zero(), total: 0, upper: 0, legs: 0 };
  for (const w of workouts) {
    const day = dayOf(w.start_time);
    if (day < from || day > to) continue;
    for (const e of w.exercises) {
      const muscles = map[e.title];
      const primary = muscles && GROUP_OF[muscles.primary];
      if (!muscles || !primary) continue;
      const n = e.sets.filter((s) => s.type !== 'warmup').length;
      for (const [group, value] of Object.entries(setShare(muscles))) load.sets[group as MuscleGroup] += value * n;
      load.total += n;
      load[LEGS.has(primary) ? 'legs' : 'upper'] += n;
    }
  }
  return load;
}

/** Scales to 0–1 by the largest group: the opacity of the anatomy and the radius of the radial. */
export function normalize(sets: MuscleSets): MuscleSets {
  const max = Math.max(...Object.values(sets));
  return Object.fromEntries(MUSCLE_GROUPS.map((g) => [g, max > 0 ? sets[g] / max : 0])) as MuscleSets;
}

/** Effective sets for each of the last `weeks` Monday-to-Sunday weeks, the current one last. */
export function weeklyMuscleSets(workouts: RawWorkout[], map: MuscleMap, today: string, weeks = 12) {
  const thisWeek = weekStart(today);
  return Array.from({ length: weeks }, (_, i) => {
    const start = addDays(thisWeek, (i - weeks + 1) * 7);
    return { weekStart: start, sets: muscleLoad(workouts, map, start, addDays(start, 6)).sets };
  });
}
