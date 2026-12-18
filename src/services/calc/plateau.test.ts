import { describe, expect, it } from 'vitest';
import { currentRun, standing } from '@/services/calc/plateau';
import { exerciseTimelines } from '@/services/calc/records';
import { workout } from '@/test/builders';

const timeline = (days: Record<string, string>) =>
  exerciseTimelines(Object.entries(days).map(([day, specs]) => workout(day, { Row: specs }))).get('Row')!;

describe('standing', () => {
  const flat = timeline({ '2026-10-01': '50x10', '2026-10-08': '50x10', '2026-10-15': '50x9', '2026-10-22': '50x10' });

  it('is stalled after 4 weeks and 3 sessions without a record', () => {
    expect(standing(flat, '2026-10-29')).toMatchObject({ status: 'stalled', daysSinceBest: 28, sessionsSinceBest: 3 });
  });

  it('is still active one day short of 4 weeks', () => {
    expect(standing(flat, '2026-10-28')!.status).toBe('active');
  });

  it('is still active with only 2 sessions since the best, however long ago', () => {
    expect(standing(flat.slice(0, 3), '2026-11-20')!.status).toBe('active');
  });

  it('is active again right after a record', () => {
    const t = timeline({ '2026-09-01': '50x10', '2026-09-08': '50x10', '2026-09-15': '50x10', '2026-10-20': '50x10', '2026-10-27': '50x11' });
    expect(standing(t, '2026-10-28')).toMatchObject({ status: 'active', daysSinceBest: 1, sessionsSinceBest: 0 });
  });

  it('is idle, not stalled, after 8 weeks without training', () => {
    expect(standing(flat, '2026-12-17')).toMatchObject({ status: 'idle', daysSinceSession: 56 });
    expect(standing(flat, '2026-12-16')!.status).toBe('stalled');
  });

  it('never calls a bodyweight exercise stalled', () => {
    const t = timeline({ '2026-10-01': 'x10', '2026-10-08': 'x10', '2026-10-15': 'x10', '2026-10-22': 'x10' });
    expect(standing(t, '2026-11-30')).toMatchObject({ status: 'active', daysSinceBest: null, sessionsSinceBest: null });
  });

  it('is null for an empty timeline', () => {
    expect(standing([], '2026-12-17')).toBeNull();
  });
});

describe('currentRun', () => {
  it('starts after the last break of 8 weeks or more', () => {
    const t = timeline({ '2025-11-06': '35x10', '2025-11-14': '40x10', '2026-03-01': '36x12', '2026-03-06': '41x12', '2026-04-20': '45x12' });
    expect(currentRun(t).map((s) => s.date)).toEqual(['2026-03-01', '2026-03-06', '2026-04-20']);
  });

  it('is the whole timeline when there was no long break', () => {
    const t = timeline({ '2026-03-01': '36x12', '2026-03-06': '41x12' });
    expect(currentRun(t)).toHaveLength(2);
  });
});
