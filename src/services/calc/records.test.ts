import { describe, expect, it } from 'vitest';
import { bestByReps, exerciseTimelines, recordsByMonth } from '@/services/calc/records';
import { workout } from '@/test/builders';

const LAT = 'Lat Pulldown (Cable)';
const workouts = [
  workout('2026-11-04', { [LAT]: '73x8 73x8' }),
  workout('2026-11-11', { [LAT]: '73x9 73x10' }),
  workout('2026-11-25', { [LAT]: '73x10 73x8' }),
  workout('2026-12-02', { [LAT]: '73x11 73x9' }),
  workout('2026-12-15', { [LAT]: '36x10w 73x12 73x10', 'Pull Up': 'x10 x8' }),
];
const timelines = exerciseTimelines(workouts);
const lat = timelines.get(LAT)!;

describe('exerciseTimelines', () => {
  it('does not count the first session as a record', () => {
    expect(lat[0]).toMatchObject({ isRecord: false, gain: null, delta: null });
  });

  it('marks a record when the estimated 1RM beats every earlier session', () => {
    expect(lat.map((s) => s.isRecord)).toEqual([false, true, false, true, true]);
    expect(lat.map((s) => s.gain?.toFixed(1))).toEqual([undefined, '4.9', undefined, '2.4', '2.4']);
  });

  it('gives the delta against the last time, also when it is not a record', () => {
    expect(lat.map((s) => s.delta?.toFixed(1))).toEqual([undefined, '4.9', '0.0', '2.4', '2.4']);
  });

  it('sums volume without warm-ups', () => {
    expect(lat[4]!.volume).toBe(73 * 12 + 73 * 10);
  });

  it('keeps bodyweight exercises out of the 1RM', () => {
    expect(timelines.get('Pull Up')![0]).toMatchObject({ top: null, isRecord: false, delta: null });
  });

  it('treats assistance weight as no load', () => {
    const t = exerciseTimelines([
      workout('2026-01-01', { 'Chest Dip (Assisted)': '30x8' }),
      workout('2026-01-08', { 'Chest Dip (Assisted)': '40x8' }),
    ]);
    expect(t.get('Chest Dip (Assisted)')!.map((s) => s.isRecord)).toEqual([false, false]);
  });

  it('merges variants only when a group was confirmed', () => {
    const close = 'Lat Pulldown - Close Grip (Cable)';
    const both = [workout('2026-01-01', { [LAT]: '50x10' }), workout('2026-01-08', { [close]: '55x10' })];
    expect(exerciseTimelines(both).get(LAT)).toHaveLength(1);
    const merged = exerciseTimelines(both, { [close]: LAT });
    expect(merged.get(LAT)!.map((s) => s.isRecord)).toEqual([false, true]);
    expect(merged.has(close)).toBe(false);
  });

  it('treats an exercise repeated in one workout as one session', () => {
    const w = workout('2026-01-01', { [LAT]: '50x10' });
    w.exercises.push({ ...w.exercises[0]!, index: 1, sets: workout('x', { a: '60x10' }).exercises[0]!.sets });
    expect(exerciseTimelines([w]).get(LAT)).toHaveLength(1);
    expect(exerciseTimelines([w]).get(LAT)![0]!.top!.weight_kg).toBe(60);
  });
});

describe('bestByReps', () => {
  it('finds the heaviest weight for each exact rep count and when it was first done', () => {
    expect(bestByReps(lat)).toEqual([
      { reps: 8, weight_kg: 73, date: '2026-11-04' },
      { reps: 9, weight_kg: 73, date: '2026-11-11' },
      { reps: 10, weight_kg: 73, date: '2026-11-11' },
      { reps: 11, weight_kg: 73, date: '2026-12-02' },
      { reps: 12, weight_kg: 73, date: '2026-12-15' },
    ]);
  });

  it('counts exact reps, never "at least"', () => {
    const t = exerciseTimelines([workout('2026-01-01', { Row: '60x8 50x12' })]).get('Row')!;
    expect(bestByReps(t).map((r) => [r.reps, r.weight_kg])).toEqual([[8, 60], [12, 50]]);
  });
});

describe('recordsByMonth', () => {
  it('counts records per calendar month', () => {
    expect(recordsByMonth(timelines.values())).toEqual({ '2026-11': 1, '2026-12': 2 });
  });
});

describe('deltas', () => {
  it('skip a comparison across a break of 8 weeks or more', () => {
    const t = exerciseTimelines([
      workout('2026-10-13', { Curl: '50x12' }),
      workout('2026-12-16', { Curl: '14x11' }),
      workout('2026-12-20', { Curl: '15x11' }),
    ]).get('Curl')!;
    expect(t.map((s) => s.delta?.toFixed(1))).toEqual([undefined, undefined, '1.4']);
  });
});

describe('body weight', () => {
  it('is added to a weighted lift and taken from an assisted one', () => {
    const t = exerciseTimelines(
      [workout('2026-12-07', { 'Pull Up (Weighted)': '20x5', 'Chest Dip (Assisted)': '30x8' })],
      {},
      () => 80,
    );
    expect(t.get('Pull Up (Weighted)')![0]!.top).toMatchObject({ weight_kg: 100, reps: 5 });
    expect(t.get('Chest Dip (Assisted)')![0]!.top).toMatchObject({ weight_kg: 50, reps: 8 });
    // The logged sets stay as Hevy has them.
    expect(t.get('Pull Up (Weighted)')![0]!.sets[0]!.weight_kg).toBe(20);
  });

  it('leaves other weighted moves as logged', () => {
    const t = exerciseTimelines([workout('2026-12-07', { 'Russian Twist (Weighted)': '10x20' })], {}, () => 80);
    expect(t.get('Russian Twist (Weighted)')![0]!.top).toMatchObject({ weight_kg: 10 });
  });
});
