import { describe, expect, it } from 'vitest';
import { weekStreak } from '@/services/calc/consistency';
import { addDays } from '@/utils/date';

/** n workouts on consecutive days from a Monday. */
const week = (monday: string, n: number) => Array.from({ length: n }, (_, i) => addDays(monday, i));

describe('weekStreak', () => {
  const days = [...week('2026-11-23', 4), ...week('2026-11-30', 6), ...week('2026-12-07', 5), ...week('2026-12-14', 3)];

  it('counts full weeks back from the last one and ignores a week still in progress', () => {
    expect(weekStreak(days, '2026-12-16')).toBe(3);
  });

  it('counts the week in progress once it reaches the target', () => {
    expect(weekStreak([...days, '2026-12-17'], '2026-12-17')).toBe(4);
  });

  it('stops at the first week below the target', () => {
    expect(weekStreak([...week('2026-11-09', 5), ...week('2026-11-16', 3), ...days], '2026-12-16')).toBe(3);
    expect(weekStreak(days, '2026-12-16', 5)).toBe(2);
  });

  it('is zero when last week missed the target', () => {
    expect(weekStreak(week('2026-12-07', 2), '2026-12-16')).toBe(0);
    expect(weekStreak([], '2026-12-16')).toBe(0);
  });
});
