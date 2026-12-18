import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEMO_MUSCLE_MAP } from '@/data/muscleMap';
import { muscleLoad, weeklyMuscleSets } from '@/services/calc/muscles';
import { currentRun, standing } from '@/services/calc/plateau';
import { loadStep, nextLoad } from '@/services/calc/progression';
import { bestByReps, exerciseTimelines, recordsByMonth } from '@/services/calc/records';
import { parseHevyCsv } from '@/services/importExport/hevyCsv';
import { addDays } from '@/utils/date';

/**
 * Validation against the owner's real Hevy export. The file holds personal
 * data and is git-ignored, so this suite skips itself wherever it is absent.
 */
const FIXTURE = 'fixtures/workouts.csv';
const present = existsSync(FIXTURE);
const parsed = present ? parseHevyCsv(readFileSync(FIXTURE, 'utf8')) : { workouts: [], errors: [] };

describe.skipIf(!present)('demo validation (fixtures/workouts.csv)', () => {
  const { workouts, errors } = parsed;

  it('parses the whole export: 204 workouts, 2,512 sets, 78 exercises', () => {
    const exercises = workouts.flatMap((w) => w.exercises);
    expect(errors).toEqual([]);
    expect(workouts).toHaveLength(204);
    expect(exercises.flatMap((e) => e.sets)).toHaveLength(2512);
    expect(new Set(exercises.map((e) => e.title)).size).toBe(78);
  });

  // The original brief said 27 for November; that figure ignored the 12-rep rule.
  it('counts 23 records in December 2026 and 22 in November', () => {
    const months = recordsByMonth(exerciseTimelines(workouts).values());
    expect(months['2026-12']).toBe(23);
    expect(months['2026-11']).toBe(22);
  });

  it('Lat Pulldown (Cable): 50.4 → 102.2 kg from March to December 2026, with 14 records', () => {
    const lat = exerciseTimelines(workouts).get('Lat Pulldown (Cable)')!;
    const run = currentRun(lat);
    expect(run[0]!.date).toBe('2026-03-01');
    expect(run[0]!.top!.e1rm).toBeCloseTo(50.4);
    expect(Math.max(...run.map((s) => s.top!.e1rm))).toBeCloseTo(102.2);
    expect(run.filter((s) => s.isRecord)).toHaveLength(14);
    expect(bestByReps(lat)).toEqual([
      { reps: 8, weight_kg: 73, date: '2026-11-04' },
      { reps: 10, weight_kg: 73, date: '2026-11-11' },
      { reps: 12, weight_kg: 73, date: '2026-12-15' },
    ]);
    expect(nextLoad(lat.at(-1)!, loadStep('Lat Pulldown (Cable)', lat))).toEqual({ weight_kg: 73, reps: 12, sets: 2, up: false });
    expect(loadStep('Lat Pulldown (Cable)', lat)).toBe(4);
  });

  it('has 12 stalled exercises on 16 December 2026', () => {
    const all = [...exerciseTimelines(workouts).values()].map((t) => standing(t, '2026-12-16')!.status);
    expect(all.filter((s) => s === 'stalled')).toHaveLength(12);
  });

  it('maps all 78 exercises to muscles', () => {
    const titles = new Set(workouts.flatMap((w) => w.exercises.map((e) => e.title)));
    expect([...titles].filter((t) => !DEMO_MUSCLE_MAP[t])).toEqual([]);
    expect(Object.keys(DEMO_MUSCLE_MAP)).toHaveLength(78);
  });

  it('last 4 weeks: 88% upper body, shoulders 20.0 and quadriceps 3.0 sets a week', () => {
    const today = '2026-12-16';
    const load = muscleLoad(workouts, DEMO_MUSCLE_MAP, addDays(today, -27), today);
    expect(load).toMatchObject({ total: 243, upper: 215, legs: 28 });
    expect(Math.round((load.upper / load.total) * 100)).toBe(88);
    const perWeek = Object.fromEntries(Object.entries(load.sets).map(([g, v]) => [g, (v / 4).toFixed(1)]));
    expect(perWeek).toEqual({
      shoulders: '20.0', biceps: '14.9', triceps: '14.0', back: '12.8', chest: '6.5', quadriceps: '3.0',
      forearms: '2.8', glutes: '2.5', hamstrings: '2.5', calves: '1.0', abs: '0.0',
    });
  });

  it('reproduces the 12-week heat map of the design', () => {
    const weeks = weeklyMuscleSets(workouts, DEMO_MUSCLE_MAP, '2026-12-16');
    expect(weeks[0]!.weekStart).toBe('2026-09-28');
    const row = (g: keyof (typeof weeks)[number]['sets']) => weeks.map((w) => w.sets[g]);
    expect(row('shoulders')).toEqual([2, 1, 12, 23, 18, 20.5, 27, 24, 8, 29.5, 21, 13.5]);
    expect(row('biceps')).toEqual([23, 12.5, 18, 17, 14, 18, 13, 19.5, 8, 14, 19, 9]);
    expect(row('triceps')).toEqual([14, 7, 12, 9, 12, 15.5, 17, 17, 8, 14.5, 20, 8.5]);
    expect(row('back')).toEqual([12, 11, 14, 21, 10, 18, 13, 14, 9, 13, 12, 7]);
    expect(row('chest')).toEqual([0, 0, 0, 2, 2, 7, 10, 6, 4, 9, 8, 5]);
    expect(row('quadriceps')).toEqual([2, 7, 2, 2, 2, 4, 0, 2, 4, 6, 2, 0]);
    expect(row('forearms')).toEqual([8.5, 1.5, 3, 1.5, 1.5, 2, 1.5, 3, 1.5, 2, 3.5, 2.5]);
    expect(row('glutes')).toEqual([0, 5, 2, 2, 2, 5, 0, 2, 3, 5, 2, 0]);
    expect(row('hamstrings')).toEqual([0, 5, 3, 3, 3, 5, 0, 3, 2, 5, 3, 0]);
    expect(row('calves')).toEqual([2, 2, 0, 0, 0, 3, 0, 0, 2, 2, 0, 0]);
    expect(row('abs')).toEqual([0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
});
