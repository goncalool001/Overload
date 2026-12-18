import { MUSCLE_GROUPS, TARGET_SETS, type MuscleGroup, type MuscleSets } from '@/services/calc/muscles';
import type { Standing } from '@/services/calc/plateau';
import type { WorkoutKind } from '@/services/calc/workoutKind';
import { addDays } from '@/utils/date';

export type Insight =
  /** At least half of a routine's exercises are stalled; `since` is when the last of them last improved. */
  | { type: 'kindStalled'; kind: WorkoutKind; since: string }
  | { type: 'stalled'; count: number };

interface Tracked {
  kind: WorkoutKind;
  standing: Standing;
}

/** The one line the Today screen leads with; null when nothing is stalled. */
export function headline(exercises: Tracked[], today: string): Insight | null {
  const inPlay = exercises.filter((e) => e.standing.status !== 'idle' && e.standing.daysSinceBest !== null);
  const stalled = inPlay.filter((e) => e.standing.status === 'stalled');
  if (!stalled.length) return null;

  let worst: { kind: WorkoutKind; share: number; days: number } | null = null;
  for (const kind of new Set(stalled.map((e) => e.kind))) {
    const ofKind = stalled.filter((e) => e.kind === kind);
    const share = ofKind.length / inPlay.filter((e) => e.kind === kind).length;
    if (ofKind.length >= 2 && share >= 0.5 && (!worst || share > worst.share)) {
      worst = { kind, share, days: Math.min(...ofKind.map((e) => e.standing.daysSinceBest!)) };
    }
  }
  return worst
    ? { type: 'kindStalled', kind: worst.kind, since: addDays(today, -worst.days) }
    : { type: 'stalled', count: stalled.length };
}

export type MuscleInsight =
  /** Legs get under a quarter of the sets. */
  | { type: 'legs'; setsPerWeek: number }
  /** The trained group furthest below the weekly target. */
  | { type: 'low'; group: MuscleGroup; setsPerWeek: number };

/** The one line the Muscles screen ends with; null when the picture is balanced. */
export function muscleHeadline(load: { total: number; legs: number; setsPerWeek: MuscleSets }, weeks: number): MuscleInsight | null {
  if (!load.total) return null;
  if (load.legs / load.total < 0.25) return { type: 'legs', setsPerWeek: load.legs / weeks };
  const low = MUSCLE_GROUPS.filter((g) => load.setsPerWeek[g] > 0 && load.setsPerWeek[g] < TARGET_SETS.min).sort(
    (a, b) => load.setsPerWeek[a] - load.setsPerWeek[b],
  )[0];
  return low ? { type: 'low', group: low, setsPerWeek: load.setsPerWeek[low] } : null;
}
