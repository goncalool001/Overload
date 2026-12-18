import type { ExerciseSession } from '@/services/calc/records';
import { daysBetween } from '@/utils/date';

/** Stalled: this long without a record, and at least this many sessions since. */
export const STALL_WEEKS = 4;
export const STALL_SESSIONS = 3;
/** Not trained for this long: the exercise is idle, which is not the same as stalled. */
export const IDLE_WEEKS = 8;

export type ExerciseStatus = 'active' | 'stalled' | 'idle';

export interface Standing {
  status: ExerciseStatus;
  daysSinceSession: number;
  /** Since the best estimated 1RM was set; null when the exercise has no 1RM. */
  daysSinceBest: number | null;
  sessionsSinceBest: number | null;
}

/** Where an exercise stands today; null for an empty timeline. */
export function standing(timeline: ExerciseSession[], today: string): Standing | null {
  const last = timeline.at(-1);
  if (!last) return null;

  let bestDate: string | null = null;
  let sessionsSinceBest = 0;
  for (const s of timeline) {
    if (!s.top) continue;
    if (bestDate === null || s.isRecord) {
      bestDate = s.date;
      sessionsSinceBest = 0;
    } else {
      sessionsSinceBest++;
    }
  }

  const daysSinceSession = daysBetween(last.date, today);
  const daysSinceBest = bestDate === null ? null : daysBetween(bestDate, today);
  const stalled = daysSinceBest !== null && daysSinceBest >= STALL_WEEKS * 7 && sessionsSinceBest >= STALL_SESSIONS;
  return {
    status: daysSinceSession >= IDLE_WEEKS * 7 ? 'idle' : stalled ? 'stalled' : 'active',
    daysSinceSession,
    daysSinceBest,
    sessionsSinceBest: bestDate === null ? null : sessionsSinceBest,
  };
}

/** Sessions since the last break of 8+ weeks: the stretch a "since March" headline describes. */
export function currentRun(timeline: ExerciseSession[]): ExerciseSession[] {
  let start = 0;
  for (let i = 1; i < timeline.length; i++) {
    if (daysBetween(timeline[i - 1]!.date, timeline[i]!.date) >= IDLE_WEEKS * 7) start = i;
  }
  return timeline.slice(start);
}
