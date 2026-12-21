import { describe, expect, it } from 'vitest';
import type { MuscleMap } from '@/services/calc/muscles';
import { deriveTraining } from '@/services/derive/deriveTraining';
import { workout } from '@/test/builders';

const LAT = 'Lat Pulldown (Cable)';
const CLOSE = 'Lat Pulldown - Close Grip (Cable)';
const muscles: MuscleMap = {
  [LAT]: { primary: 'lats', secondary: ['biceps'] },
  [CLOSE]: { primary: 'lats', secondary: ['biceps'] },
  'Squat (Barbell)': { primary: 'quadriceps', secondary: ['glutes'] },
};
const workouts = [
  workout('2026-12-01', { [LAT]: '70x10 70x9', 'Squat (Barbell)': '60x5w 80x8' }),
  workout('2026-12-08', { [LAT]: '73x10 73x8', [CLOSE]: '60x10' }),
  workout('2026-12-15', { [LAT]: '73x12 73x12', 'Pull Up': 'x8' }),
];
const d = deriveTraining({ workouts, today: '2026-12-16', muscles });

describe('deriveTraining', () => {
  it('totals workouts, sets (warm-ups included) and exercises', () => {
    expect(d.totals).toEqual({ workouts: 3, sets: 10, exercises: 4 });
  });

  it('lists exercises most recently trained first, each with its story', () => {
    const lat = d.exercises.find((e) => e.name === LAT)!;
    expect(d.exercises.at(-1)!.name).toBe('Squat (Barbell)');
    expect(lat.run).toMatchObject({ since: '2026-12-01', records: 2 });
    expect(lat.run!.from).toBeCloseTo(93.33);
    expect(lat.run!.best).toBeCloseTo(102.2);
    expect(lat.standing.status).toBe('active');
    expect(lat.next).toEqual({ weight_kg: 75.5, reps: [8, 8], up: true });
  });

  it('cuts each run to the scope', () => {
    const scoped = deriveTraining({ workouts, today: '2026-12-16', muscles, scopeFrom: '2026-12-05' });
    const lat = scoped.exercises.find((e) => e.name === LAT)!;
    expect(lat.run).toMatchObject({ since: '2026-12-08', records: 2 });
    expect(lat.run!.sessions).toHaveLength(2);
    expect(scoped.exercises.find((e) => e.name === 'Squat (Barbell)')!.run).toBeNull();
    expect(scoped.recordsByMonth).toEqual(d.recordsByMonth);
  });

  it('has no run and no next load for bodyweight exercises', () => {
    expect(d.exercises.find((e) => e.name === 'Pull Up')).toMatchObject({ run: null, next: null });
  });

  it('lists workouts newest first with a delta per exercise', () => {
    const [last, middle] = d.workouts;
    expect(last).toMatchObject({ date: '2026-12-15', kind: 'pull', minutes: 60, sets: 3, volume: 73 * 24, records: 1 });
    expect(last!.rows.map((r) => [r.exercise, r.isRecord, r.isNew])).toEqual([
      [LAT, true, false],
      ['Pull Up', false, true],
    ]);
    expect(middle!.rows[0]!.delta).toBeCloseTo(4);
  });

  it('follows confirmed variant groups everywhere', () => {
    const grouped = deriveTraining({ workouts, today: '2026-12-16', muscles, groups: { [CLOSE]: LAT } });
    expect(grouped.totals.exercises).toBe(3);
    expect(grouped.workouts[1]!.rows.map((r) => r.exercise)).toEqual([LAT]);
  });

  it('summarises the last 4 weeks of muscle work', () => {
    expect(d.muscles).toMatchObject({ from: '2026-11-19', to: '2026-12-16', total: 8, upper: 7, legs: 1 });
    expect(d.muscles.setsPerWeek.back).toBe(1.75);
    expect(d.muscles.normalized).toMatchObject({ back: 1, biceps: 0.5 });
    expect(d.muscles.normalized.quadriceps).toBeCloseTo(1 / 7);
    expect(d.muscles.weeks).toHaveLength(12);
    expect(d.recordsByMonth).toEqual({ '2026-12': 2 });
  });

  it('summarises this week and this month for the Today screen', () => {
    expect(d.today.month).toEqual({
      key: '2026-12', workouts: 3, previousWorkouts: 0, volume: 73 * 24 + 73 * 18 + 600 + 70 * 19 + 640, previousVolume: 0,
      records: 2, previousRecords: 0, previousUntil: '2026-11-16',
    });
    expect(d.today).toMatchObject({ stalled: 0, inPlay: 3 });
    expect(d.today.strip).toHaveLength(30);
    expect(d.today.strip.at(-2)).toEqual({ date: '2026-12-15', kind: 'pull' });
    expect(d.today.strip.at(-1)).toEqual({ date: '2026-12-16', kind: null });
  });

  it('lists records newest first and tags each exercise with its routine', () => {
    expect(d.records.map((r) => [r.exercise, r.date])).toEqual([
      [LAT, '2026-12-15'],
      [LAT, '2026-12-08'],
    ]);
    expect(d.records[0]!.gain).toBeCloseTo(102.2 - 97.33, 1);
    expect(d.exercises.every((e) => e.kind === 'pull')).toBe(true);
  });

  it('reports on each goal, and can start an exercise at its goal', () => {
    const goals = [
      { id: 'a', type: 'strength' as const, exercise: LAT, target: 110, start: '2026-12-05', deadline: '2027-03-01' },
      { id: 'b', type: 'strength' as const, exercise: 'Nothing', target: 50, start: '2026-12-05', deadline: '2027-03-01' },
      { id: 'c', type: 'consistency' as const, perWeek: 1, weeks: 4, start: '2026-11-30' },
    ];
    const g = deriveTraining({ workouts, today: '2026-12-16', muscles, goals, scopeFrom: 'goal' });
    expect(g.goals.map((p) => [p.goal.id, p.status, Math.round(p.now)])).toEqual([
      ['a', 'on', 102],
      ['c', 'remaining', 3],
    ]);
    expect(g.exercises.find((e) => e.name === LAT)!.run!.since).toBe('2026-12-08');
    expect(g.exercises.find((e) => e.name === 'Squat (Barbell)')!.run!.since).toBe('2026-12-01');
  });

  it('puts the body into pull ups once there are weigh-ins, and knows the latest weight', () => {
    const w = [workout('2026-12-07', { 'Pull Up (Weighted)': '20x5' })];
    const plain = deriveTraining({ workouts: w, today: '2026-12-16', muscles });
    const withBody = deriveTraining({ workouts: w, today: '2026-12-16', muscles, weighIns: [{ date: '2026-12-01', weight_kg: 80 }] });
    expect(plain.exercises[0]!.run!.best).toBeCloseTo(23.3, 1);
    expect(withBody.exercises[0]!.run!.best).toBeCloseTo(116.7, 1);
    expect([plain.bodyWeight, withBody.bodyWeight]).toEqual([null, 80]);
  });

  it('suggests the next routine from the rotation, with the exercises of its last session', () => {
    const rotation = [
      workout('2026-12-01', { Press: '50x10' }, 'Push'),
      workout('2026-12-02', { [LAT]: '70x10' }, 'Pull'),
      workout('2026-12-03', { 'Squat (Barbell)': '80x8' }, 'Lower'),
      workout('2026-12-08', { Press: '52x10', Fly: '20x12' }, 'Push'),
      workout('2026-12-09', { [LAT]: '72x10' }, 'Pull'),
    ];
    expect(deriveTraining({ workouts: rotation, today: '2026-12-10', muscles }).today.next).toEqual({
      kind: 'lower',
      date: '2026-12-03',
      exercises: ['Squat (Barbell)'],
    });
  });
});
