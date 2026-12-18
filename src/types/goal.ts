/** A goal the user set. Stored as is; progress, pace and status are derived. */
export type Goal =
  /** Reach an estimated 1RM on an exercise by a date. */
  | { id: string; type: 'strength'; exercise: string; target: number; start: string; deadline: string }
  /** String together `weeks` weeks of at least `perWeek` workouts. */
  | { id: string; type: 'consistency'; perWeek: number; weeks: number; start: string };
