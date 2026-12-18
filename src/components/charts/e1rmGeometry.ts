import type { ExerciseSession } from '@/services/calc/records';
import { addDays, daysBetween } from '@/utils/date';

/** Plot box inside the 330 × 172 viewBox of the design. */
const LEFT = 28;
const RIGHT = 320;
const TOP = 10;
const BOTTOM = 130;
const STEPS = [1, 2.5, 5, 10, 20, 25, 50, 100, 200];

export interface E1rmGeometry {
  points: { x: number; y: number; highlight: boolean; session: ExerciseSession }[];
  /** Best-so-far step line. */
  path: string;
  yTicks: { y: number; value: number }[];
  xTicks: { x: number; day: string }[];
  /** Longest stretch without a record, when it reaches 4 weeks. */
  stall: { x: number; width: number; weeks: number } | null;
  best: number;
}

/** Lays out a run of sessions exactly as the design draws the estimated-1RM chart. */
export function e1rmGeometry(sessions: ExerciseSession[]): E1rmGeometry | null {
  const run = sessions.filter((s) => s.top);
  const first = run[0];
  const last = run.at(-1);
  if (!first || !last) return null;

  const values = run.map((s) => s.top!.e1rm);
  const min = Math.min(...values);
  const best = Math.max(...values);
  // Four grid lines: the smallest tidy step whose three intervals cover the data.
  let step = STEPS.at(-1)!;
  let low = 0;
  for (const candidate of STEPS) {
    low = Math.floor(min / (candidate / 2)) * (candidate / 2);
    if (low + 3 * candidate >= best) {
      step = candidate;
      break;
    }
  }
  const span = Math.max(1, daysBetween(first.date, last.date));
  const x = (day: string) => LEFT + (daysBetween(first.date, day) * (RIGHT - LEFT)) / span;
  const y = (value: number) => BOTTOM - ((value - low) * (BOTTOM - TOP)) / (3 * step);

  const points = run.map((s, i) => ({ x: x(s.date), y: y(s.top!.e1rm), highlight: i === 0 || s.isRecord, session: s }));
  const marks = points.filter((p) => p.highlight);
  const path =
    `M${marks[0]!.x.toFixed(1)} ${marks[0]!.y.toFixed(1)}` +
    marks.slice(1).map((p) => `H${p.x.toFixed(1)}V${p.y.toFixed(1)}`).join('') +
    `H${RIGHT}`;

  // Gaps between records, plus the open one since the last record.
  const stops = [...marks.map((p) => p.session.date), last.date];
  let stall: E1rmGeometry['stall'] = null;
  for (let i = 1; i < stops.length; i++) {
    const days = daysBetween(stops[i - 1]!, stops[i]!);
    if (days >= 28 && days / 7 > (stall?.weeks ?? 0)) {
      stall = { x: x(stops[i - 1]!), width: x(stops[i]!) - x(stops[i - 1]!), weeks: days / 7 };
    }
  }
  if (stall) stall.weeks = Math.floor(stall.weeks);

  const months: string[] = [];
  for (let day = `${first.date.slice(0, 7)}-01`; day <= last.date; day = `${addDays(day, 32).slice(0, 7)}-01`) months.push(day);
  const every = Math.ceil(months.length / 5);
  const xTicks = months.filter((_, i) => i % every === 0).map((day) => ({ x: Math.max(LEFT, x(day)), day }));

  return {
    points,
    path,
    yTicks: [0, 1, 2, 3].map((i) => ({ y: y(low + i * step), value: low + i * step })),
    xTicks,
    stall,
    best,
  };
}
