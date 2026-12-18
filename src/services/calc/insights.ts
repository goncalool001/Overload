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
