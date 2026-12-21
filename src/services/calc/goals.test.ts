import { describe, expect, it } from 'vitest';
import { consistencyProgress, goalChanges, strengthProgress } from '@/services/calc/goals';
import { monthlyPace } from '@/services/calc/trend';
import type { Goal } from '@/types/goal';
import { addDays } from '@/utils/date';

describe('monthlyPace', () => {
  it('is the slope of the series per month', () => {
    const points = [0, 30, 61, 91].map((d, i) => ({ date: addDays('2026-01-01', d), value: 100 + i * 5 }));
    expect(monthlyPace(points)).toBeCloseTo(5, 0);
  });

  it('needs four sessions on more than one day', () => {
    expect(monthlyPace([{ date: '2026-01-01', value: 1 }, { date: '2026-02-01', value: 2 }, { date: '2026-03-01', value: 3 }])).toBeNull();
    expect(monthlyPace(Array.from({ length: 4 }, () => ({ date: '2026-01-01', value: 1 })))).toBeNull();
  });
});

describe('strengthProgress', () => {
  const goal: Extract<Goal, { type: 'strength' }> = { id: 'g', type: 'strength', exercise: 'Lat', target: 110, start: '2026-09-01', deadline: '2027-03-01' };
  // +2 kg every two weeks from 80 kg on 1 Sep.
  const rising = Array.from({ length: 8 }, (_, i) => ({ date: addDays('2026-09-01', i * 14), e1rm: 80 + i * 2 }));

  it('is on pace when the best is on or above the line from start to target', () => {
    // 98 of 181 days gone towards 100 kg: should be at 80 + 20 × 0.541 = 90.8, and the best is 94.
    const p = strengthProgress({ ...goal, target: 100 }, rising, '2026-12-08')!;
    expect(p).toMatchObject({ status: 'on', now: 94 });
    expect(p.progress).toBeCloseTo(0.94);
    expect(p.expected).toBeCloseTo(0.908, 2);
  });

  it('is behind when the same progress faces a higher target', () => {
    expect(strengthProgress(goal, rising, '2026-12-08')).toMatchObject({ status: 'behind', now: 94 });
  });

  it('shows no arrival date without progress', () => {
    const flat = rising.map((s) => ({ ...s, e1rm: 80 }));
    const p = strengthProgress(goal, flat, '2026-12-08')!;
    expect(p).toMatchObject({ status: 'behind', eta: null });
    expect(p.expected).toBeCloseTo((80 + 30 * (98 / 181)) / 110);
  });

  it('projects the day the trend reaches the target', () => {
    const p = strengthProgress(goal, rising, '2026-12-08')!;
    expect(p.pace).toBeCloseTo(4.35, 1);
    // 16 kg to go at 4.35 kg a month: about 112 days.
    expect(p.eta).toBe('2027-03-30');
  });

  it('is reached at or above the target', () => {
    expect(strengthProgress(goal, [...rising, { date: '2026-12-10', e1rm: 110 }], '2026-12-10')).toMatchObject({ status: 'reached', eta: null, progress: 1 });
  });

  it('is null for an exercise without sessions', () => {
    expect(strengthProgress(goal, [], '2026-12-08')).toBeNull();
  });
});

describe('consistencyProgress', () => {
  const goal: Extract<Goal, { type: 'consistency' }> = { id: 'c', type: 'consistency', perWeek: 4, weeks: 12, start: '2026-09-28' };
  const weeks = (n: number, from = '2026-09-28') => Array.from({ length: n }, (_, w) => [0, 1, 2, 3].map((d) => addDays(from, w * 7 + d))).flat();

  it('has one week to go after 11 straight weeks, with this week under way', () => {
    const days = [...weeks(11), '2026-12-14', '2026-12-15', '2026-12-16'];
    expect(consistencyProgress(goal, days, '2026-12-16')).toMatchObject({
      status: 'remaining', now: 11, remaining: 1, thisWeek: 3, weekEnds: '2026-12-20',
    });
    expect(consistencyProgress(goal, days, '2026-12-16').expected).toBeCloseTo(11 / 12);
  });

  it('is behind once a week was missed', () => {
    const days = [...weeks(5), ...weeks(4, '2026-11-16')];
    expect(consistencyProgress(goal, days, '2026-12-16')).toMatchObject({ status: 'behind', now: 4 });
  });

  it('is reached with the full streak', () => {
    expect(consistencyProgress(goal, weeks(12), '2026-12-21')).toMatchObject({ status: 'reached', now: 12, remaining: 0, progress: 1 });
  });
});

describe('goalChanges', () => {
  const a: Goal = { id: 'a', type: 'consistency', perWeek: 4, weeks: 12, start: '2026-09-28' };
  const b: Goal = { id: 'b', type: 'consistency', perWeek: 3, weeks: 8, start: '2026-10-01' };

  it('finds added, edited and removed goals, and leaves the rest alone', () => {
    const edited = { ...b, weeks: 10 };
    const c: Goal = { id: 'c', type: 'consistency', perWeek: 5, weeks: 4, start: '2026-12-01' };
    expect(goalChanges([a, b], [edited, c])).toEqual({ saved: [edited, c], removed: ['a'] });
    expect(goalChanges([a, b], [a, b])).toEqual({ saved: [], removed: [] });
  });
});
