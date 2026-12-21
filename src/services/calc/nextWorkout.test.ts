import { describe, expect, it } from 'vitest';
import { bodyWeightOn } from '@/services/calc/bodyWeight';
import { nextKind } from '@/services/calc/nextWorkout';

describe('nextKind', () => {
  it('follows the rotation the history shows', () => {
    expect(nextKind(['push', 'pull', 'compl', 'lower', 'push', 'pull', 'compl'])).toBe('lower');
    expect(nextKind(['push', 'pull', 'compl', 'push', 'pull'])).toBe('compl');
  });

  it('breaks a tie with the routine done least recently', () => {
    // After pull came compl once and lower once; lower is older.
    expect(nextKind(['pull', 'lower', 'push', 'pull', 'compl', 'push', 'pull'])).toBe('lower');
  });

  it('is null without history, or when nothing ever followed the last routine', () => {
    expect(nextKind([])).toBeNull();
    expect(nextKind(['push', 'pull'])).toBeNull();
  });
});

describe('bodyWeightOn', () => {
  const weighIns = [
    { date: '2026-12-07', weight_kg: 80 },
    { date: '2026-12-14', weight_kg: 79.2 },
  ];
  it('takes the latest weigh-in on or before the day, or the first one before any', () => {
    expect(bodyWeightOn(weighIns, '2026-12-10')).toBe(80);
    expect(bodyWeightOn(weighIns, '2026-12-14')).toBe(79.2);
    expect(bodyWeightOn(weighIns, '2026-06-01')).toBe(80);
    expect(bodyWeightOn([], '2026-06-01')).toBeNull();
  });
});
