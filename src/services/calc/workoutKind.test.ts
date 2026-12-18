import { describe, expect, it } from 'vitest';
import { kindFromTitle, workoutKinds } from '@/services/calc/workoutKind';
import { workout } from '@/test/builders';

describe('kindFromTitle', () => {
  it('reads the routine off the title', () => {
    expect(kindFromTitle('Push')).toBe('push');
    expect(kindFromTitle('Legs')).toBe('lower');
    expect(kindFromTitle('Vstudio full body')).toBe('full');
    expect(kindFromTitle('Morning workout ☀️')).toBeNull();
  });
});

describe('workoutKinds', () => {
  const named = [
    workout('2026-12-01', { Press: '10x10', Fly: '10x10' }, 'Push'),
    workout('2026-12-02', { Row: '10x10', Pulldown: '10x10' }, 'Pull'),
    workout('2026-12-03', { Curl: '10x10', Pushdown: '10x10' }, 'Complementar'),
  ];
  const kindOf = (exercises: Record<string, string>) => {
    const w = workout('2026-12-08', exercises, 'Morning workout ☀️');
    return workoutKinds([...named, w]).get(w.id);
  };

  it('gives a generic title the kind whose workouts share its exercises', () => {
    expect(kindOf({ Curl: '10x10', Pushdown: '10x10', Plank: 'x1' })).toBe('compl');
    expect(kindOf({ Row: '10x10' })).toBe('pull');
  });

  it('is full body when no kind has the majority, or nothing is known', () => {
    expect(kindOf({ Press: '10x10', Row: '10x10' })).toBe('full');
    expect(kindOf({ Plank: 'x1' })).toBe('full');
  });
});
