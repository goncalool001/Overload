import { describe, expect, it } from 'vitest';
import { headline, muscleHeadline } from '@/services/calc/insights';
import { MUSCLE_GROUPS, type MuscleSets } from '@/services/calc/muscles';
import type { ExerciseStatus } from '@/services/calc/plateau';
import type { WorkoutKind } from '@/services/calc/workoutKind';

const ex = (kind: WorkoutKind, status: ExerciseStatus, daysSinceBest: number | null = 10) => ({
  kind,
  standing: { status, daysSinceBest, sessionsSinceBest: 5, daysSinceSession: status === 'idle' ? 80 : 2 },
});

describe('headline', () => {
  it('names the routine with at least half of its exercises stalled, since the last of them improved', () => {
    const list = [ex('push', 'stalled', 145), ex('push', 'stalled', 141), ex('push', 'active'), ex('pull', 'stalled', 40), ex('pull', 'active'), ex('pull', 'active')];
    expect(headline(list, '2026-12-16')).toEqual({ type: 'kindStalled', kind: 'push', since: '2026-07-28' });
  });

  it('falls back to a count when no routine is mostly stalled', () => {
    const list = [ex('push', 'stalled'), ex('push', 'active'), ex('push', 'active'), ex('pull', 'stalled'), ex('pull', 'active'), ex('pull', 'active')];
    expect(headline(list, '2026-12-16')).toEqual({ type: 'stalled', count: 2 });
  });

  it('ignores idle and bodyweight exercises, and is null when nothing is stalled', () => {
    expect(headline([ex('push', 'idle'), ex('pull', 'active', null), ex('pull', 'active')], '2026-12-16')).toBeNull();
  });
});

describe('muscleHeadline', () => {
  const sets = (values: Partial<MuscleSets>) => ({ ...(Object.fromEntries(MUSCLE_GROUPS.map((g) => [g, 0])) as MuscleSets), ...values });

  it('speaks of the legs when they get under a quarter of the sets', () => {
    expect(muscleHeadline({ total: 243, legs: 28, setsPerWeek: sets({ shoulders: 20 }) }, 4)).toEqual({ type: 'legs', setsPerWeek: 7 });
  });

  it('otherwise names the trained group furthest below the target', () => {
    const load = { total: 100, legs: 40, setsPerWeek: sets({ shoulders: 12, chest: 6.5, calves: 4 }) };
    expect(muscleHeadline(load, 4)).toEqual({ type: 'low', group: 'calves', setsPerWeek: 4 });
  });

  it('is null when balanced or empty', () => {
    expect(muscleHeadline({ total: 100, legs: 40, setsPerWeek: sets({ shoulders: 12, quadriceps: 11 }) }, 4)).toBeNull();
    expect(muscleHeadline({ total: 0, legs: 0, setsPerWeek: sets({}) }, 4)).toBeNull();
  });
});
