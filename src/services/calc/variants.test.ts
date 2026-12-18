import { describe, expect, it } from 'vitest';
import { movementOf, suggestVariants } from '@/services/calc/variants';

describe('movementOf', () => {
  it('drops grip and equipment', () => {
    expect(movementOf('Lat Pulldown - Close Grip (Cable)')).toBe('lat pulldown');
    expect(movementOf('Lat Pulldown (Machine)')).toBe('lat pulldown');
    expect(movementOf('Face Pull')).toBe('face pull');
  });
});

describe('suggestVariants', () => {
  const sets = new Map([
    ['Lat Pulldown (Cable)', 114],
    ['Lat Pulldown (Machine)', 21],
    ['Lat Pulldown - Close Grip (Cable)', 15],
    ['Hammer Curl (Dumbbell)', 73],
    ['Hammer Curl (Cable)', 66],
    ['Face Pull', 44],
    ['Chest Dip (Weighted)', 14],
    ['Chest Dip (Assisted)', 8],
  ]);

  it('pairs each variant with the one done most, the pair with most sets first', () => {
    expect(suggestVariants(sets)).toEqual([
      { main: 'Hammer Curl (Dumbbell)', variant: 'Hammer Curl (Cable)' },
      { main: 'Lat Pulldown (Cable)', variant: 'Lat Pulldown (Machine)' },
      { main: 'Lat Pulldown (Cable)', variant: 'Lat Pulldown - Close Grip (Cable)' },
    ]);
  });

  it('never suggests an assisted variant, nor a movement done one way only', () => {
    const all = suggestVariants(sets).flatMap((s) => [s.main, s.variant]);
    expect(all).not.toContain('Chest Dip (Assisted)');
    expect(all).not.toContain('Chest Dip (Weighted)');
    expect(all).not.toContain('Face Pull');
  });
});
