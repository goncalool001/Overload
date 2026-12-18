import { describe, expect, it } from 'vitest';
import { epley, topSet } from '@/services/calc/e1rm';
import { sets } from '@/test/builders';

describe('epley', () => {
  it('is weight × (1 + reps / 30)', () => {
    expect(epley(73, 12)).toBeCloseTo(102.2);
    expect(epley(36, 12)).toBeCloseTo(50.4);
    expect(epley(73, 10)).toBeCloseTo(97.333);
  });
});

describe('topSet', () => {
  it('takes the best working set', () => {
    expect(topSet(sets('73x12 73x10'))).toMatchObject({ weight_kg: 73, reps: 12 });
  });

  it('ignores warm-ups and dropsets', () => {
    expect(topSet(sets('100x10w 50x8 200x10d'))?.e1rm).toBe(epley(50, 8));
  });

  it('ignores sets above 12 reps when the session has one of 12 or fewer', () => {
    expect(topSet(sets('30x14 32.5x6 32.5x5'))).toMatchObject({ weight_kg: 32.5, reps: 6, e1rm: 39 });
  });

  it('falls back to high-rep sets when there is nothing else', () => {
    expect(topSet(sets('5x16 5x14'))).toMatchObject({ weight_kg: 5, reps: 16 });
  });

  it('counts a set taken to failure as a working set', () => {
    expect(topSet(sets('60x8f'))?.e1rm).toBe(76);
  });

  it('is null for bodyweight and cardio', () => {
    expect(topSet(sets('x15 x12'))).toBeNull();
    expect(topSet(sets('0x10'))).toBeNull();
    expect(topSet([])).toBeNull();
  });
});
