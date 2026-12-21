import { loadedSets } from '@/services/calc/e1rm';
import type { ExerciseSession } from '@/services/calc/records';

/** Double progression works inside this rep range. */
export const REP_RANGE = { min: 8, max: 12 };

const median = (values: number[]): number => {
  const v = [...values].sort((a, b) => a - b);
  const mid = v.length >> 1;
  return v.length % 2 ? v[mid]! : (v[mid - 1]! + v[mid]!) / 2;
};

/**
 * Smallest jump the equipment allows. A bar takes 2.5 kg; a machine, cable or
 * dumbbell rack is read off the weights already used on it (the median gap).
 */
export function loadStep(title: string, timeline: ExerciseSession[]): number {
  if (/\((barbell|smith machine)\)/i.test(title)) return 2.5;
  const weights = [...new Set(timeline.flatMap((s) => loadedSets(s.sets).map((set) => set.weight_kg)))].sort((a, b) => a - b);
  const gaps = weights.slice(1).map((w, i) => w - weights[i]!);
  // shortcut: under 3 gaps the history says too little; 2 kg dumbbells / 2.5 kg otherwise. Make it a per-exercise setting if it is ever wrong.
  if (gaps.length < 3) return /\(dumbbell\)/i.test(title) ? 2 : 2.5;
  return median(gaps);
}

export interface NextLoad {
  weight_kg: number;
  /** Target reps for each working set, in order. */
  reps: number[];
  /** True when the load goes up a step. */
  up: boolean;
}

/**
 * Double progression from the last session: keep the weight and add one rep a
 * set until every set reaches the top of the rep range, then add one step and
 * restart at the bottom.
 */
export function nextLoad(last: ExerciseSession, step: number, range = REP_RANGE): NextLoad | null {
  const loaded = loadedSets(last.sets);
  if (!last.top || !loaded.length) return null;
  const weight = Math.max(...loaded.map((s) => s.weight_kg));
  const working = loaded.filter((s) => s.weight_kg === weight);
  const up = working.every((s) => s.reps >= range.max);
  // One more rep a set, never past the top: a 6-rep set at RPE 10 is not asked for 12.
  return { weight_kg: up ? weight + step : weight, reps: working.map((s) => (up ? range.min : Math.min(range.max, s.reps + 1))), up };
}
