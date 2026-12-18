import type { Goal } from '@/types/goal';

/**
 * Example targets for the demo export, so the Goals screen has something to
 * show before the first real goal. They are ordinary goals: edit or remove them.
 */
export const DEMO_GOALS: Goal[] = [
  { id: 'demo-lat', type: 'strength', exercise: 'Lat Pulldown (Cable)', target: 110, start: '2026-09-01', deadline: '2027-02-28' },
  { id: 'demo-rdl', type: 'strength', exercise: 'Romanian Deadlift (Barbell)', target: 140, start: '2026-09-01', deadline: '2027-03-31' },
  { id: 'demo-squat', type: 'strength', exercise: 'Squat (Barbell)', target: 100, start: '2026-09-01', deadline: '2027-06-30' },
  { id: 'demo-weeks', type: 'consistency', perWeek: 4, weeks: 12, start: '2026-09-28' },
];

export const isDemoGoal = (goal: Goal): boolean => goal.id.startsWith('demo-');
