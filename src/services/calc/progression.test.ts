import { describe, expect, it } from 'vitest';
import { loadStep, nextLoad } from '@/services/calc/progression';
import { exerciseTimelines } from '@/services/calc/records';
import { workout } from '@/test/builders';

const timeline = (title: string, ...sessions: string[]) =>
  exerciseTimelines(sessions.map((specs, i) => workout(`2026-01-${String(i + 1).padStart(2, '0')}`, { [title]: specs }))).get(title)!;

describe('loadStep', () => {
  it('is 2.5 kg on a bar', () => {
    expect(loadStep('Squat (Barbell)', timeline('Squat (Barbell)', '60x8', '70x8', '80x8', '100x8'))).toBe(2.5);
    expect(loadStep('Bench Press (Smith Machine)', [])).toBe(2.5);
  });

  it('is read off the weights used on a machine or cable', () => {
    const t = timeline('Lat Pulldown (Cable)', '54x10', '59x10', '64x10', '68x10', '73x10');
    expect(loadStep('Lat Pulldown (Cable)', t)).toBe(5);
  });

  it('falls back when there is too little history', () => {
    expect(loadStep('Hammer Curl (Dumbbell)', timeline('Hammer Curl (Dumbbell)', '12.5x10'))).toBe(2);
    expect(loadStep('Face Pull', [])).toBe(2.5);
  });
});

describe('nextLoad', () => {
  const last = (specs: string) => timeline('Lat Pulldown (Cable)', specs).at(-1)!;

  it('keeps the weight and adds one rep a set, up to the top of the range', () => {
    expect(nextLoad(last('36x10w 73x12 73x10'), 4)).toEqual({ weight_kg: 73, reps: [12, 11], up: false });
    expect(nextLoad(last('22.5x6 22.5x7'), 2.5)).toEqual({ weight_kg: 22.5, reps: [7, 8], up: false });
  });

  it('goes up one step, back at the bottom of the range, once every set is there', () => {
    expect(nextLoad(last('73x12 73x13'), 4)).toEqual({ weight_kg: 77, reps: [8, 8], up: true });
  });

  it('judges only the sets at the working weight', () => {
    expect(nextLoad(last('30x14 32.5x6 32.5x5'), 2.5)).toEqual({ weight_kg: 32.5, reps: [7, 6], up: false });
  });

  it('has nothing to say about bodyweight sessions', () => {
    expect(nextLoad(last('x12 x10'), 2.5)).toBeNull();
  });
});
