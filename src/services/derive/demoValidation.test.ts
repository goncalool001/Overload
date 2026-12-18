import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { currentRun, standing } from '@/services/calc/plateau';
import { loadStep, nextLoad } from '@/services/calc/progression';
import { bestByReps, exerciseTimelines, recordsByMonth } from '@/services/calc/records';
import { parseHevyCsv } from '@/services/importExport/hevyCsv';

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
});
