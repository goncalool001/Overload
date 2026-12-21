import { weekStreak } from '@/services/calc/consistency';
import { DAYS_PER_MONTH, monthlyPace } from '@/services/calc/trend';
import type { Goal } from '@/types/goal';
import { addDays, daysBetween, weekStart } from '@/utils/date';

/** `remaining` is a consistency goal still being built, week by week. */
export type GoalStatus = 'reached' | 'on' | 'behind' | 'remaining';

interface Progress {
  status: GoalStatus;
  /** Where you are, as a fraction of the target (0–1). */
  progress: number;
  /** Where you should be today, as a fraction of the target (0–1). */
  expected: number;
}

export type StrengthProgress = Progress & {
  goal: Extract<Goal, { type: 'strength' }>;
  /** Best estimated 1RM of the current run. */
  now: number;
  /** Trend of the run, kg per month; null with fewer than 4 sessions. */
  pace: number | null;
  /** Day the trend reaches the target; null when it never does or already has. */
  eta: string | null;
};

export type ConsistencyProgress = Progress & {
  goal: Extract<Goal, { type: 'consistency' }>;
  /** Consecutive weeks that met the target. */
  now: number;
  remaining: number;
  thisWeek: number;
  /** Sunday of the week in progress. */
  weekEnds: string;
};

export type GoalProgress = StrengthProgress | ConsistencyProgress;

/** What changed between two versions of the goal list: goals added or edited, and ids removed. */
export function goalChanges(prev: Goal[], next: Goal[]): { saved: Goal[]; removed: string[] } {
  const before = new Map(prev.map((g) => [g.id, g]));
  const kept = new Set(next.map((g) => g.id));
  return { saved: next.filter((g) => before.get(g.id) !== g), removed: prev.filter((g) => !kept.has(g.id)).map((g) => g.id) };
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** A strength goal against the sessions of the exercise's current run (those with an estimated 1RM, oldest first). */
export function strengthProgress(
  goal: Extract<Goal, { type: 'strength' }>,
  sessions: { date: string; e1rm: number }[],
  today: string,
): StrengthProgress | null {
  if (!sessions.length) return null;
  const now = Math.max(...sessions.map((s) => s.e1rm));
  // The line you should be on runs from the best at the start of the goal to the target at the deadline.
  const before = sessions.filter((s) => s.date <= goal.start);
  const base = before.length ? Math.max(...before.map((s) => s.e1rm)) : sessions[0]!.e1rm;
  const elapsed = clamp(daysBetween(goal.start, today) / Math.max(1, daysBetween(goal.start, goal.deadline)));
  const shouldBe = base + (goal.target - base) * elapsed;

  const pace = monthlyPace(sessions.map((s) => ({ date: s.date, value: s.e1rm })));
  const reached = now >= goal.target;
  const eta = !reached && pace && pace > 0 ? addDays(today, Math.ceil(((goal.target - now) / pace) * DAYS_PER_MONTH)) : null;
  return {
    goal,
    status: reached ? 'reached' : now >= shouldBe ? 'on' : 'behind',
    progress: clamp(now / goal.target),
    expected: clamp(shouldBe / goal.target),
    now,
    pace,
    eta,
  };
}

/** A consistency goal against the days trained. */
export function consistencyProgress(goal: Extract<Goal, { type: 'consistency' }>, workoutDays: string[], today: string): ConsistencyProgress {
  const monday = weekStart(today);
  const now = weekStreak(workoutDays, today, goal.perWeek);
  // Full weeks since the goal started: the streak you would have with none missed.
  const due = Math.min(goal.weeks, Math.max(0, Math.floor(daysBetween(weekStart(goal.start), monday) / 7)));
  return {
    goal,
    status: now >= goal.weeks ? 'reached' : now >= due ? 'remaining' : 'behind',
    progress: clamp(now / goal.weeks),
    expected: clamp(due / goal.weeks),
    now,
    remaining: Math.max(0, goal.weeks - now),
    thisWeek: workoutDays.filter((d) => d >= monday && d <= today).length,
    weekEnds: addDays(monday, 6),
  };
}
