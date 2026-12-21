import { loadedSets, topSet, type TopSet } from '@/services/calc/e1rm';
import type { RawSet, RawWorkout } from '@/types/training';
import { IDLE_WEEKS } from '@/services/calc/plateau';
import { dayOf, daysBetween } from '@/utils/date';
import { bodyLoad } from '@/utils/exercise';

/** One exercise in one workout, placed on that exercise's timeline. */
export interface ExerciseSession {
  exercise: string;
  workoutId: string;
  /** Local calendar day, 'YYYY-MM-DD'. */
  date: string;
  sets: RawSet[];
  /** The set behind the session's estimated 1RM; null for bodyweight and cardio. */
  top: TopSet | null;
  /** Σ weight × reps. Dropsets count, warm-ups do not. */
  volume: number;
  /** Estimated 1RM above every earlier session. The first session is the baseline, not a record. */
  isRecord: boolean;
  /** Gain over the previous best, on records only. */
  gain: number | null;
  /** Estimated 1RM against the last time the exercise was done; null the first time. */
  delta: number | null;
}


/**
 * The sets as the load really lifted: body weight plus the added load, or
 * minus the assistance. Without a body weight an assisted lift has no load
 * and a weighted one counts only what was added.
 */
function liftedSets(title: string, sets: RawSet[], body: number | null): RawSet[] | null {
  const kind = bodyLoad(title);
  if (!kind) return sets;
  if (body === null) return kind === 'assisted' ? null : sets;
  const sign = kind === 'assisted' ? -1 : 1;
  return sets.map((s) => ({ ...s, weight_kg: body + sign * (s.weight_kg ?? 0) }));
}

/** Two sets that are equal on paper must not differ by float noise and fake a record. */
const EPSILON = 1e-9;

const volumeOf = (sets: RawSet[]) =>
  sets.reduce((sum, s) => (s.type === 'warmup' ? sum : sum + (s.weight_kg ?? 0) * (s.reps ?? 0)), 0);

/**
 * Every exercise's sessions, oldest first, with records and deltas marked.
 * `groups` maps a variant's title to the movement it was confirmed to belong
 * to; titles not in it stand alone.
 */
export function exerciseTimelines(
  workouts: RawWorkout[],
  groups: Record<string, string> = {},
  /** Body weight on a day, for pull ups and dips; null when unknown. */
  bodyWeight: (day: string) => number | null = () => null,
): Map<string, ExerciseSession[]> {
  const timelines = new Map<string, ExerciseSession[]>();
  const ordered = [...workouts].sort((a, b) => a.start_time.localeCompare(b.start_time));

  for (const w of ordered) {
    // The same exercise twice in one workout is one session.
    const inWorkout = new Map<string, RawSet[]>();
    for (const e of w.exercises) {
      const key = groups[e.title] ?? e.title;
      inWorkout.set(key, [...(inWorkout.get(key) ?? []), ...e.sets]);
    }
    for (const [exercise, sets] of inWorkout) {
      const timeline = timelines.get(exercise) ?? [];
      timelines.set(exercise, timeline);
      const date = dayOf(w.start_time);
      const lifted = liftedSets(exercise, sets, bodyWeight(date));
      timeline.push({
        exercise,
        workoutId: w.id,
        date,
        sets,
        top: lifted && topSet(lifted),
        volume: volumeOf(sets),
        isRecord: false,
        gain: null,
        delta: null,
      });
    }
  }

  for (const timeline of timelines.values()) {
    let best: number | null = null;
    let previous: number | null = null;
    let previousDate = '';
    for (const s of timeline) {
      if (!s.top) continue;
      const e1rm = s.top.e1rm;
      // After 8+ weeks away the last session says little (another machine, another grip): no delta.
      if (previous !== null && daysBetween(previousDate, s.date) < IDLE_WEEKS * 7) s.delta = e1rm - previous;
      if (best !== null && e1rm > best + EPSILON) {
        s.isRecord = true;
        s.gain = e1rm - best;
      }
      best = best === null ? e1rm : Math.max(best, e1rm);
      previous = e1rm;
      previousDate = s.date;
    }
  }
  return timelines;
}

export interface RepRecord {
  /** Threshold: the set had at least this many reps. */
  reps: number;
  weight_kg: number;
  /** Day that weight was first lifted for that many reps. */
  date: string;
}

/** Heaviest weight lifted for at least N reps, for each threshold that was ever reached. */
export function bestByReps(timeline: ExerciseSession[], thresholds: number[] = [8, 10, 12]): RepRecord[] {
  return thresholds.flatMap((reps) => {
    let best: RepRecord | null = null;
    for (const s of timeline) {
      for (const set of loadedSets(s.sets)) {
        if (set.reps >= reps && (!best || set.weight_kg > best.weight_kg)) {
          best = { reps, weight_kg: set.weight_kg, date: s.date };
        }
      }
    }
    return best ? [best] : [];
  });
}

/** Records per calendar month ('YYYY-MM'), across all exercises. */
export function recordsByMonth(timelines: Iterable<ExerciseSession[]>): Record<string, number> {
  const months: Record<string, number> = {};
  for (const timeline of timelines) {
    for (const s of timeline) {
      if (s.isRecord) months[s.date.slice(0, 7)] = (months[s.date.slice(0, 7)] ?? 0) + 1;
    }
  }
  return months;
}
