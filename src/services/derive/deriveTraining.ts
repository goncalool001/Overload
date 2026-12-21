import { bodyWeightOn, type WeighIn } from '@/services/calc/bodyWeight';
import { weekStreak } from '@/services/calc/consistency';
import { nextKind } from '@/services/calc/nextWorkout';
import { bodyLoad } from '@/utils/exercise';
import type { TopSet } from '@/services/calc/e1rm';
import { consistencyProgress, strengthProgress, type GoalProgress } from '@/services/calc/goals';
import { headline, muscleHeadline, type Insight, type MuscleInsight } from '@/services/calc/insights';
import { muscleLoad, normalize, weeklyMuscleSets, type ExerciseMuscles, type MuscleMap, type MuscleSets } from '@/services/calc/muscles';
import { currentRun, standing, type Standing } from '@/services/calc/plateau';
import { loadStep, nextLoad, type NextLoad } from '@/services/calc/progression';
import { bestByReps, exerciseTimelines, recordsByMonth, type ExerciseSession, type RepRecord } from '@/services/calc/records';
import { workoutKinds, type WorkoutKind } from '@/services/calc/workoutKind';
import type { Goal } from '@/types/goal';
import type { RawSet, RawWorkout } from '@/types/training';
import { addDays, dayOf } from '@/utils/date';

export interface DeriveTrainingInput {
  workouts: RawWorkout[];
  /** Local day the figures are as of, 'YYYY-MM-DD'. */
  today: string;
  muscles: MuscleMap;
  /** Confirmed variant groups: variant title → movement it counts as. */
  groups?: Record<string, string>;
  goals?: Goal[];
  /** Weigh-ins, oldest first: they put the body into pull-up and dip 1RMs. */
  weighIns?: WeighIn[];
  /**
   * First day in scope; each exercise's run is cut to it. A day, 'goal' to
   * start each exercise at its own strength goal, or nothing for the whole run.
   */
  scopeFrom?: string;
}

export interface DerivedExercise {
  name: string;
  muscles: ExerciseMuscles | undefined;
  /** The routine it is most often part of. */
  kind: WorkoutKind;
  /** A weighted pull up or dip without weigh-ins: its 1RM is the added load only. */
  addedLoadOnly: boolean;
  /** Sessions, oldest first. */
  timeline: ExerciseSession[];
  standing: Standing;
  /**
   * Progress since the last 8-week break (or since the scope starts, if later):
   * first and best estimated 1RM, records set, and the sessions behind them.
   * Null when no session in that stretch has an estimated 1RM.
   */
  run: { since: string; from: number; best: number; records: number; sessions: ExerciseSession[] } | null;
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
  rows: { exercise: string; sets: RawSet[]; top: TopSet | null; delta: number | null; isRecord: boolean; isNew: boolean }[];
}

export interface RecordEvent {
  exercise: string;
  date: string;
  e1rm: number;
  gain: number;
}

export interface DerivedToday {
  /**
   * The calendar month of `today` so far, against the month before up to the
   * same day (`previousUntil`), so an early month is never weighed against a whole one.
   */
  month: {
    key: string;
    workouts: number;
    previousWorkouts: number;
    volume: number;
    previousVolume: number;
    records: number;
    previousRecords: number;
    previousUntil: string;
  };
  /** Stalled exercises out of those in play (trained in the last 8 weeks, with a 1RM). */
  stalled: number;
  inPlay: number;
  /** The routine that usually comes next, and the exercises of its latest session. */
  next: { kind: WorkoutKind; date: string; exercises: string[] } | null;
  /** Consecutive weeks with at least 4 workouts. */
  weekStreak: number;
  /** The last 30 days, oldest first; kind is null on rest days. */
  strip: { date: string; kind: WorkoutKind | null }[];
  insight: Insight | null;
}

export interface DerivedTraining {
  totals: { workouts: number; sets: number; exercises: number };
  /** Latest body weight, kg; null without weigh-ins. */
  bodyWeight: number | null;
  /** One entry per goal, in the order they were set; goals on unknown exercises are left out. */
  goals: GoalProgress[];
  today: DerivedToday;
  /** Every record, newest first. */
  records: RecordEvent[];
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
    insight: MuscleInsight | null;
  };
}

const MUSCLE_WEEKS = 4;

/** What to train next: the usual routine after the last one, over the last 12 weeks, as last done. */
function nextWorkout(newestFirst: DerivedWorkout[], today: string): DerivedToday['next'] {
  // Full body sessions sit outside the Push / Pull / Complementar / Lower rotation: they would only add noise.
  const recent = newestFirst.filter((w) => w.date > addDays(today, -12 * 7) && w.kind !== 'full').reverse();
  const kind = nextKind(recent.map((w) => w.kind));
  const model = kind && recent.findLast((w) => w.kind === kind);
  return model ? { kind: model.kind, date: model.date, exercises: model.rows.map((r) => r.exercise) } : null;
}

/** The value that appears most; the latest one wins a tie. */
function mostCommon<T>(values: T[]): T {
  const counts = new Map<T, number>();
  let best = values[0] as T;
  for (const v of values) {
    const n = (counts.get(v) ?? 0) + 1;
    counts.set(v, n);
    if (n >= counts.get(best)!) best = v;
  }
  return best;
}

/**
 * Pure orchestrator: everything the screens show, derived from the raw
 * workouts. Nothing here is stored; no screen recomputes any of it.
 */
export function deriveTraining({ workouts, today, muscles, groups = {}, goals = [], weighIns = [], scopeFrom = '' }: DeriveTrainingInput): DerivedTraining {
  const timelines = exerciseTimelines(workouts, groups, weighIns.length ? (day) => bodyWeightOn(weighIns, day) : undefined);
  const goalStart = new Map(goals.flatMap((g) => (g.type === 'strength' ? [[g.exercise, g.start] as const] : [])));

  const kinds = workoutKinds(workouts);

  const exercises: DerivedExercise[] = [...timelines].map(([name, timeline]) => {
    const from = scopeFrom === 'goal' ? (goalStart.get(name) ?? '') : scopeFrom;
    const run = currentRun(timeline).filter((s) => s.top && s.date >= from);
    return {
      name,
      muscles: muscles[name],
      kind: mostCommon(timeline.map((s) => kinds.get(s.workoutId)!)),
      addedLoadOnly: !weighIns.length && bodyLoad(name) === 'weighted',
      timeline,
      standing: standing(timeline, today)!,
      run: run.length
        ? {
            since: run[0]!.date,
            from: run[0]!.top!.e1rm,
            best: Math.max(...run.map((s) => s.top!.e1rm)),
            records: run.filter((s) => s.isRecord).length,
            sessions: run,
          }
        : null,
      repRecords: bestByReps(timeline),
      next: nextLoad(timeline.at(-1)!, loadStep(name, timeline)),
    };
  });
  exercises.sort((a, b) => b.timeline.at(-1)!.date.localeCompare(a.timeline.at(-1)!.date));

  const sessionOf = new Map<string, ExerciseSession>();
  for (const timeline of timelines.values()) for (const s of timeline) sessionOf.set(`${s.workoutId}|${s.exercise}`, s);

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
        sets: s.sets,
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

  const workoutDays = derivedWorkouts.map((w) => w.date);
  const goalProgress = goals.flatMap((goal): GoalProgress[] => {
    if (goal.type === 'consistency') return [consistencyProgress(goal, workoutDays, today)];
    // Always the whole run, whatever the scope: a goal is judged on all of it.
    const sessions = currentRun(timelines.get(goal.exercise) ?? []).flatMap((s) => (s.top ? [{ date: s.date, e1rm: s.top.e1rm }] : []));
    const progress = strengthProgress(goal, sessions, today);
    return progress ? [progress] : [];
  });

  const records: RecordEvent[] = [...timelines.values()]
    .flat()
    .filter((s) => s.isRecord)
    .map((s) => ({ exercise: s.exercise, date: s.date, e1rm: s.top!.e1rm, gain: s.gain! }))
    .sort((a, b) => b.date.localeCompare(a.date) || b.gain - a.gain);
  const byMonth = recordsByMonth(timelines.values());

  const volumeOf = (list: DerivedWorkout[]) => list.reduce((sum, w) => sum + w.volume, 0);
  const month = today.slice(0, 7);
  const monthEnd = addDays(`${month}-01`, -1);
  const previousStart = `${monthEnd.slice(0, 7)}-01`;
  const previousUntil = [addDays(previousStart, Number(today.slice(8)) - 1), monthEnd].sort()[0]!;
  const between = (from: string, to: string) => derivedWorkouts.filter((w) => w.date >= from && w.date <= to);
  const kindOn = new Map(derivedWorkouts.map((w) => [w.date, w.kind]));
  const withMax = exercises.filter((e) => e.run && e.standing.status !== 'idle');

  return {
    totals: {
      workouts: workouts.length,
      sets: derivedWorkouts.reduce((n, w) => n + w.sets, 0),
      exercises: timelines.size,
    },
    today: {
      month: {
        key: month,
        workouts: between(`${month}-01`, today).length,
        previousWorkouts: between(previousStart, previousUntil).length,
        volume: volumeOf(between(`${month}-01`, today)),
        previousVolume: volumeOf(between(previousStart, previousUntil)),
        records: byMonth[month] ?? 0,
        previousRecords: records.filter((r) => r.date >= previousStart && r.date <= previousUntil).length,
        previousUntil,
      },
      stalled: withMax.filter((e) => e.standing.status === 'stalled').length,
      inPlay: withMax.length,
      next: nextWorkout(derivedWorkouts, today),
      weekStreak: weekStreak(workoutDays, today),
      strip: Array.from({ length: 30 }, (_, i) => {
        const date = addDays(today, i - 29);
        return { date, kind: kindOn.get(date) ?? null };
      }),
      insight: headline(exercises, today),
    },
    bodyWeight: weighIns.length ? bodyWeightOn(weighIns, today) : null,
    goals: goalProgress,
    records,
    exercises,
    workouts: derivedWorkouts,
    recordsByMonth: byMonth,
    muscles: {
      from,
      to: today,
      setsPerWeek,
      normalized: normalize(setsPerWeek),
      total: load.total,
      upper: load.upper,
      legs: load.legs,
      weeks: weeklyMuscleSets(workouts, muscles, today),
      insight: muscleHeadline({ total: load.total, legs: load.legs, setsPerWeek }, MUSCLE_WEEKS),
    },
  };
}
