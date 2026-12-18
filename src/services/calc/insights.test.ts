import { describe, expect, it } from 'vitest';
import { headline } from '@/services/calc/insights';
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
