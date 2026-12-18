import { describe, expect, it } from 'vitest';
import { muscleLoad, normalize, setShare, weeklyMuscleSets, type MuscleMap } from '@/services/calc/muscles';
import { workout } from '@/test/builders';

const map: MuscleMap = {
  Row: { primary: 'upper_back', secondary: ['lats', 'biceps'] },
  Squat: { primary: 'quadriceps', secondary: ['glutes', 'hamstrings'] },
  Press: { primary: 'shoulders', secondary: ['triceps'] },
  Treadmill: { primary: 'cardio', secondary: [] },
};

describe('setShare', () => {
  it('gives 1 to the primary group and 0.5 to each secondary', () => {
    expect(setShare(map.Squat!)).toEqual({ quadriceps: 1, glutes: 0.5, hamstrings: 0.5 });
  });

  it('never counts the same group twice', () => {
    expect(setShare(map.Row!)).toEqual({ back: 1, biceps: 0.5 });
  });
});

describe('muscleLoad', () => {
  const workouts = [
    workout('2026-12-01', { Row: '40x10w 60x10 60x10 40x12d', Treadmill: 'x1' }),
    workout('2026-12-03', { Squat: '80x8 80x8', Unknown: '10x10' }),
    workout('2026-12-20', { Press: '30x10' }),
  ];
  const load = muscleLoad(workouts, map, '2026-12-01', '2026-12-07');

  it('counts working sets and dropsets, not warm-ups', () => {
    expect(load.sets.back).toBe(3);
    expect(load.sets.biceps).toBe(1.5);
  });

  it('leaves out cardio, unmapped exercises and days outside the window', () => {
    expect(load.total).toBe(5);
    expect(load.sets.shoulders).toBe(0);
  });

  it('splits sets into upper body and legs by primary muscle', () => {
    expect(load).toMatchObject({ upper: 3, legs: 2 });
    expect(load.sets.glutes).toBe(1);
  });

  it('buckets by Monday-to-Sunday week, current week last', () => {
    const weeks = weeklyMuscleSets(workouts, map, '2026-12-16', 3);
    expect(weeks.map((w) => w.weekStart)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14']);
    expect(weeks.map((w) => w.sets.back)).toEqual([3, 0, 0]);
    expect(weeks[2]!.sets.shoulders).toBe(1);
  });
});

describe('normalize', () => {
  it('divides by the largest group', () => {
    const n = normalize({ ...muscleLoad([], map, '', '').sets, shoulders: 20, quadriceps: 3, back: 10 });
    expect(n).toMatchObject({ shoulders: 1, quadriceps: 0.15, back: 0.5, abs: 0 });
  });

  it('is all zeros when nothing was trained', () => {
    expect(normalize(muscleLoad([], map, '', '').sets).shoulders).toBe(0);
  });
});
