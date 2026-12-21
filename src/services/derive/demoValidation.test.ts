import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEMO_MUSCLE_MAP } from '@/data/muscleMap';
import { MUSCLE_GROUPS, type MuscleGroup } from '@/services/calc/muscles';
import { deriveTraining } from '@/services/derive/deriveTraining';
import { parseHevyCsv } from '@/services/importExport/hevyCsv';
import { addDays } from '@/utils/date';

/**
 * Validation against the owner's real Hevy export, as of its last day. The
 * file holds personal data and is git-ignored, so this suite skips itself
 * wherever it is absent.
 */
const FIXTURE = 'fixtures/workouts.csv';
const TODAY = '2026-12-16';
const present = existsSync(FIXTURE);
const parsed = present ? parseHevyCsv(readFileSync(FIXTURE, 'utf8')) : { workouts: [], errors: [] };

describe.skipIf(!present)('demo validation (fixtures/workouts.csv)', () => {
  const d = deriveTraining({ workouts: parsed.workouts, today: TODAY, muscles: DEMO_MUSCLE_MAP });
  const exercise = (name: string) => d.exercises.find((e) => e.name === name)!;

  it('reads the whole export: 204 workouts, 2,512 sets, 78 exercises', () => {
    expect(parsed.errors).toEqual([]);
    expect(d.totals).toEqual({ workouts: 204, sets: 2512, exercises: 78 });
  });

  // The original brief said 27 for November; that figure ignored the 12-rep rule.
  it('counts 23 records in December 2026 and 22 in November', () => {
    expect(d.recordsByMonth['2026-12']).toBe(23);
    expect(d.recordsByMonth['2026-11']).toBe(22);
  });

  it('Lat Pulldown (Cable): 50.4 → 102.2 kg from March to December 2026, with 14 records', () => {
    const lat = exercise('Lat Pulldown (Cable)');
    expect(lat.run!.since).toBe('2026-03-01');
    expect(lat.run!.from).toBeCloseTo(50.4);
    expect(lat.run!.best).toBeCloseTo(102.2);
    expect(lat.run!.records).toBe(14);
    expect(lat.repRecords.filter((r) => r.reps >= 8 && r.reps <= 12)).toEqual([
      { reps: 8, weight_kg: 73, date: '2026-11-04' },
      { reps: 9, weight_kg: 73, date: '2026-11-04' },
      { reps: 10, weight_kg: 73, date: '2026-11-11' },
      { reps: 11, weight_kg: 73, date: '2026-12-02' },
      { reps: 12, weight_kg: 73, date: '2026-12-15' },
    ]);
    expect(lat.next).toEqual({ weight_kg: 73, reps: [12, 11], up: false });
  });

  it('last 4 weeks: 88% upper body, shoulders 20.0 and quadriceps 3.0 sets a week', () => {
    const m = d.muscles;
    expect(m).toMatchObject({ total: 243, upper: 215, legs: 28 });
    expect(Math.round((m.upper / m.total) * 100)).toBe(88);
    expect(Object.fromEntries(MUSCLE_GROUPS.map((g) => [g, m.setsPerWeek[g].toFixed(1)]))).toEqual({
      shoulders: '20.0', biceps: '14.9', triceps: '14.0', back: '12.8', chest: '6.5', quadriceps: '3.0',
      forearms: '2.8', glutes: '2.5', hamstrings: '2.5', calves: '1.0', abs: '0.0', traps: '0.0',
    });
    expect(m.normalized.shoulders).toBe(1);
    expect(m.normalized.quadriceps).toBeCloseTo(0.15);
  });

  it('maps all 78 exercises to muscles', () => {
    expect(d.exercises.filter((e) => !e.muscles).map((e) => e.name)).toEqual([]);
    expect(Object.keys(DEMO_MUSCLE_MAP)).toHaveLength(78);
  });

  it('reproduces the 12-week heat map of the design', () => {
    expect(d.muscles.weeks[0]!.weekStart).toBe('2026-09-28');
    const row = (g: MuscleGroup) => d.muscles.weeks.map((w) => w.sets[g]);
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

  it('reproduces the 30-day strip of the design: 22 workouts, each with its kind', () => {
    const letter = { push: 'P', pull: 'L', lower: 'W', compl: 'C', full: 'F' };
    const byDay = new Map(d.workouts.map((w) => [w.date, letter[w.kind]]));
    const strip = Array.from({ length: 30 }, (_, i) => byDay.get(addDays(TODAY, i - 29)) ?? '');
    expect(strip.join(',')).toBe('P,C,,,L,C,P,W,L,C,,,,F,P,L,C,P,W,,F,C,P,L,,C,,P,L,C');
    expect(strip.filter(Boolean)).toHaveLength(22);
  });

  it('reproduces the Pull of 15 December: 47 min, 8 sets, 5.1 t, 2 records', () => {
    const pull = d.workouts.find((w) => w.date === '2026-12-15')!;
    expect(pull).toMatchObject({ kind: 'pull', minutes: 47, sets: 8, volume: 5092, records: 2 });
    expect(pull.rows.map((r) => [r.exercise, r.top && `${r.top.weight_kg}×${r.top.reps}`, r.delta?.toFixed(1), r.isNew])).toEqual([
      ['Single Arm Cable Row', '45×12', '0.0', false],
      ['Lat Pulldown (Cable)', '73×12', '2.4', false],
      ['Face Pull', '59×12', '1.6', false],
      ['Rope Straight Arm Pulldown', '45×12', undefined, true],
    ]);
  });

  it('suggests Push after the Complementar of 16 December', () => {
    expect(d.today.next).toMatchObject({ kind: 'push', date: '2026-12-14' });
  });

  it('has 12 stalled exercises out of 37 in play', () => {
    expect(d.exercises.filter((e) => e.standing.status === 'stalled')).toHaveLength(12);
    expect(d.today).toMatchObject({ stalled: 12, inPlay: 37 });
  });

  it('Today: 13 workouts in December so far, and the latest records are from 16 December', () => {
    // December 1–16 against November 1–16.
    expect(d.today.month).toMatchObject({ workouts: 13, records: 23, previousUntil: '2026-11-16' });
    expect(d.today.weekStreak).toBe(11);
    expect(d.records.slice(0, 5).map((r) => `${r.date} ${r.exercise}`)).toEqual([
      '2026-12-16 Rotator Cuff',
      '2026-12-16 Preacher Curl (Barbell)',
      '2026-12-16 Hammer Curl (Dumbbell)',
      '2026-12-15 Lat Pulldown (Cable)',
      '2026-12-15 Face Pull',
    ]);
    expect(d.exercises.find((e) => e.name === 'Lat Pulldown (Cable)')!.kind).toBe('pull');
  });
});
