import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exerciseTimelines, recordsByMonth } from '@/services/calc/records';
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
});
