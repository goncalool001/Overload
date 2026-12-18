import { addDays, weekStart } from '@/utils/date';

/** Workouts a week that count as a consistent week, until a goal says otherwise. */
export const WEEKLY_TARGET = 4;

/**
 * Consecutive Monday-to-Sunday weeks with at least `target` workouts, counted
 * back from today. The week in progress only counts once it has reached the
 * target; before that it neither adds to the streak nor breaks it.
 */
export function weekStreak(workoutDays: string[], today: string, target = WEEKLY_TARGET): number {
  const perWeek = new Map<string, number>();
  for (const day of workoutDays) perWeek.set(weekStart(day), (perWeek.get(weekStart(day)) ?? 0) + 1);

  let week = weekStart(today);
  if ((perWeek.get(week) ?? 0) < target) week = addDays(week, -7);
  let streak = 0;
  while ((perWeek.get(week) ?? 0) >= target) {
    streak++;
    week = addDays(week, -7);
  }
  return streak;
}
