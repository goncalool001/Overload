import type { TopSet } from '@/services/calc/e1rm';
import { muscleLoad, normalize, weeklyMuscleSets, type ExerciseMuscles, type MuscleMap, type MuscleSets } from '@/services/calc/muscles';
import { currentRun, standing, type Standing } from '@/services/calc/plateau';
import { loadStep, nextLoad, type NextLoad } from '@/services/calc/progression';
import { bestByReps, exerciseTimelines, recordsByMonth, type ExerciseSession, type RepRecord } from '@/services/calc/records';
import { workoutKinds, type WorkoutKind } from '@/services/calc/workoutKind';
import type { RawWorkout } from '@/types/training';
import { addDays, dayOf } from '@/utils/date';

export interface DeriveTrainingInput {
  workouts: RawWorkout[];
  /** Local day the figures are as of, 'YYYY-MM-DD'. */
  today: string;
  muscles: MuscleMap;
  /** Confirmed variant groups: variant title → movement it counts as. */
  groups?: Record<string, string>;
}

export interface DerivedExercise {
  name: string;
  muscles: ExerciseMuscles | undefined;
  /** Sessions, oldest first. */
  timeline: ExerciseSession[];
  standing: Standing;
  /** Progress since the last 8-week break; null for exercises without an estimated 1RM. */
  run: { since: string; from: number; best: number; records: number } | null;
  repRecords: RepRecord[];
  next: NextLoad | null;
}

export interface DerivedWorkout {
  id: string;
  title: string;
  kind: WorkoutKind;
  date: string;
  minutes: number;
  /** Every logged set, warm-ups included. */
  sets: number;
  /** Σ weight × reps in kg; warm-ups excluded. */
  volume: number;
  records: number;
  rows: { exercise: string; top: TopSet | null; delta: number | null; isRecord: boolean; isNew: boolean }[];
}

export interface DerivedTraining {
  totals: { workouts: number; sets: number; exercises: number };
  /** Most recently trained first. */
  exercises: DerivedExercise[];
  /** Newest first. */
  workouts: DerivedWorkout[];
  /** 'YYYY-MM' → records set that month. */
  recordsByMonth: Record<string, number>;
  muscles: {
    /** The last 4 weeks, today included. */
    from: string;
    to: string;
    setsPerWeek: MuscleSets;
    /** 0–1 against the largest group. */
    normalized: MuscleSets;
    total: number;
    upper: number;
    legs: number;
    /** Last 12 Monday-to-Sunday weeks, the current one last. */
    weeks: { weekStart: string; sets: MuscleSets }[];
  };
}

const MUSCLE_WEEKS = 4;

/**
 * Pure orchestrator: everything the screens show, derived from the raw
 * workouts. Nothing here is stored; no screen recomputes any of it.
 */
export function deriveTraining({ workouts, today, muscles, groups = {} }: DeriveTrainingInput): DerivedTraining {
  const timelines = exerciseTimelines(workouts, groups);

  const exercises: DerivedExercise[] = [...timelines].map(([name, timeline]) => {
    const run = currentRun(timeline).filter((s) => s.top);
    return {
      name,
      muscles: muscles[name],
      timeline,
      standing: standing(timeline, today)!,
      run: run.length
        ? {
            since: run[0]!.date,
            from: run[0]!.top!.e1rm,
            best: Math.max(...run.map((s) => s.top!.e1rm)),
            records: run.filter((s) => s.isRecord).length,
          }
        : null,
      repRecords: bestByReps(timeline),
      next: nextLoad(timeline.at(-1)!, loadStep(name, timeline)),
    };
  });
  exercises.sort((a, b) => b.timeline.at(-1)!.date.localeCompare(a.timeline.at(-1)!.date));

  const sessionOf = new Map<string, ExerciseSession>();
  for (const timeline of timelines.values()) for (const s of timeline) sessionOf.set(`${s.workoutId}|${s.exercise}`, s);
  const kinds = workoutKinds(workouts);

  const derivedWorkouts: DerivedWorkout[] = workouts.map((w) => {
    const names = [...new Set(w.exercises.map((e) => groups[e.title] ?? e.title))];
    const sessions = names.map((name) => sessionOf.get(`${w.id}|${name}`)!);
    return {
      id: w.id,
      title: w.title,
      kind: kinds.get(w.id)!,
      date: dayOf(w.start_time),
      minutes: Math.round((Date.parse(w.end_time) - Date.parse(w.start_time)) / 60_000),
      sets: w.exercises.reduce((n, e) => n + e.sets.length, 0),
      volume: sessions.reduce((sum, s) => sum + s.volume, 0),
      records: sessions.filter((s) => s.isRecord).length,
      rows: sessions.map((s) => ({
        exercise: s.exercise,
        top: s.top,
        delta: s.delta,
        isRecord: s.isRecord,
        isNew: timelines.get(s.exercise)![0] === s,
      })),
    };
  });
  derivedWorkouts.sort((a, b) => b.date.localeCompare(a.date));

  const from = addDays(today, 1 - MUSCLE_WEEKS * 7);
  const load = muscleLoad(workouts, muscles, from, today);
  const setsPerWeek = Object.fromEntries(Object.entries(load.sets).map(([g, v]) => [g, v / MUSCLE_WEEKS])) as MuscleSets;

  return {
    totals: {
      workouts: workouts.length,
      sets: derivedWorkouts.reduce((n, w) => n + w.sets, 0),
      exercises: timelines.size,
    },
    exercises,
    workouts: derivedWorkouts,
    recordsByMonth: recordsByMonth(timelines.values()),
    muscles: {
      from,
      to: today,
      setsPerWeek,
      normalized: normalize(setsPerWeek),
      total: load.total,
      upper: load.upper,
      legs: load.legs,
      weeks: weeklyMuscleSets(workouts, muscles, today),
    },
  };
}
