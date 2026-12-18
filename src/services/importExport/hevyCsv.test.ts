import { describe, expect, it } from 'vitest';
import { dedupeImport, parseHevyCsv, parseHevyDate } from '@/services/importExport/hevyCsv';

const HEADER =
  '"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"';
const row = (title: string, start: string, ex: string, i: number, type: string, kg: string, reps: string, extra = ',,') =>
  `"${title}","${start}","${start}","","${ex}",,"",${i},"${type}",${kg},${reps},${extra}`;

describe('parseHevyDate', () => {
  it('reads 12-hour times', () => {
    expect(parseHevyDate('Dec 16, 2026, 7:07 AM')).toBe('2026-12-16T07:07:00');
    expect(parseHevyDate('Nov 6, 2025, 12:05 AM')).toBe('2025-11-06T00:05:00');
    expect(parseHevyDate('Nov 6, 2025, 12:05 PM')).toBe('2025-11-06T12:05:00');
    expect(parseHevyDate('Nov 6, 2025, 9:30 PM')).toBe('2025-11-06T21:30:00');
    expect(parseHevyDate('16/12/2026')).toBeNull();
  });
});

describe('parseHevyCsv', () => {
  const csv = [
    HEADER,
    row('Pull', 'Dec 15, 2026, 6:00 PM', 'Lat Pulldown (Cable)', 0, 'warmup', '36', '10'),
    row('Pull', 'Dec 15, 2026, 6:00 PM', 'Lat Pulldown (Cable)', 1, 'normal', '73', '12', ',,10'),
    row('Pull', 'Dec 15, 2026, 6:00 PM', 'Treadmill', 0, 'normal', '', '', '1.5,600,'),
    row('Push', 'Dec 14, 2026, 7:00 AM', 'Push Up', 0, 'normal', '', '20'),
    row('Push', 'not a date', 'Push Up', 1, 'normal', '', '20'),
    row('Push', 'Dec 14, 2026, 7:00 AM', 'Push Up', 1, 'banana', '', '20'),
  ].join('\n');
  const { workouts, errors } = parseHevyCsv(csv);

  it('groups rows into workouts, oldest first', () => {
    expect(workouts.map((w) => w.title)).toEqual(['Push', 'Pull']);
    expect(workouts[1]!.id).toBe('csv-2026-12-15T18:00');
  });

  it('groups sets into exercises and keeps empty values as null', () => {
    const [lat, treadmill] = workouts[1]!.exercises;
    expect(lat!.sets.map((s) => [s.type, s.weight_kg, s.reps, s.rpe])).toEqual([
      ['warmup', 36, 10, null],
      ['normal', 73, 12, 10],
    ]);
    expect(treadmill!.sets[0]).toMatchObject({ weight_kg: null, reps: null, distance_meters: 1500, duration_seconds: 600 });
  });

  it('reports bad rows with their line and skips them', () => {
    expect(errors).toEqual([
      { line: 6, message: 'bad start_time "not a date"' },
      { line: 7, message: 'bad set_type "banana"' },
    ]);
    expect(workouts[0]!.exercises[0]!.sets).toHaveLength(1);
  });

  it('rejects a file without the Hevy columns', () => {
    expect(parseHevyCsv('a,b\n1,2').errors[0]!.message).toMatch(/missing columns/);
  });

  it('does not import a workout that is already stored', () => {
    const { fresh, duplicates } = dedupeImport([workouts[0]!], workouts);
    expect(fresh.map((w) => w.title)).toEqual(['Pull']);
    expect(duplicates.map((w) => w.title)).toEqual(['Push']);
  });
});
