import { describe, expect, it } from 'vitest';
import { e1rmSeries, metricSeries, progressGeometry } from '@/components/charts/progressGeometry';
import { exerciseTimelines } from '@/services/calc/records';
import { workout } from '@/test/builders';

const run = (days: Record<string, string>) =>
  exerciseTimelines(Object.entries(days).map(([day, specs]) => workout(day, { Lat: specs }))).get('Lat')!;

describe('progressGeometry', () => {
  const g = progressGeometry(
    e1rmSeries(run({ '2026-03-01': '36x12', '2026-03-06': '41x12', '2026-05-01': '41x12', '2026-09-08': '64x12', '2026-10-21': '67x12', '2026-12-15': '73x12' })),
  )!;

  it('uses the axis of the design: 50 to 110 kg, 2 px per kg', () => {
    expect(g.yTicks.map((t) => [t.value, t.y])).toEqual([[50, 130], [70, 90], [90, 50], [110, 10]]);
    expect(g.points[0]).toMatchObject({ x: 28, highlight: true });
    expect(g.points[0]!.y).toBeCloseTo(129.2);
    expect(g.points.at(-1)!.x).toBe(320);
    expect(g.points.at(-1)!.y).toBeCloseTo(25.6);
  });

  it('highlights the baseline and the records, and steps the best line through them', () => {
    expect(g.points.map((p) => p.highlight)).toEqual([true, true, false, true, true, true]);
    expect(g.path.startsWith('M28.0 129.2H33.1V115.2')).toBe(true);
    expect(g.path.endsWith('H320')).toBe(true);
  });

  it('labels every other month from the first one', () => {
    expect(g.xTicks.map((t) => t.day.slice(5, 7))).toEqual(['03', '05', '07', '09', '11']);
    expect(g.xTicks[0]!.x).toBe(28);
    expect(g.xTicks[1]!.x).toBeCloseTo(89.6, 0);
  });

  it('shades the longest stretch without a record', () => {
    expect(g.stall).toMatchObject({ weeks: 26 });
    expect(progressGeometry(e1rmSeries(run({ '2026-03-01': '36x12', '2026-03-06': '41x12' })))!.stall).toBeNull();
  });

  it('charts other metrics with their own bests', () => {
    const t = run({ '2026-03-01': '36x12 36x10', '2026-03-06': '41x8', '2026-03-12': '41x12' });
    expect(metricSeries(t, 'weight').map((p) => [p.value, p.highlight])).toEqual([[36, true], [41, true], [41, false]]);
    expect(metricSeries(t, 'reps').map((p) => p.value)).toEqual([12, 8, 12]);
    expect(metricSeries(t, 'volume').map((p) => p.value)).toEqual([792, 328, 492]);
  });

  it('is null without loaded sessions', () => {
    expect(progressGeometry(e1rmSeries(run({ '2026-03-01': 'x12' })))).toBeNull();
  });
});
