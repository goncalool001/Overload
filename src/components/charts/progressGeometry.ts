import { addDays, daysBetween } from '@/utils/date';

/** Plot box inside the 330 × 172 viewBox of the design. */
const LEFT = 28;
const RIGHT = 320;
const TOP = 10;
const BOTTOM = 130;
const STEPS = [1, 2.5, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2500, 5000, 10000];

/** One session on the chart. `highlight` marks a new best. */
export interface ChartPoint {
  key: string;
  /** The set behind the value, when one set defines it. */
  set?: { weight_kg: number | null; reps: number | null };
  date: string;
  value: number;
  highlight: boolean;
}

export interface ProgressGeometry {
  points: (ChartPoint & { x: number; y: number })[];
  /** Best-so-far step line. */
  path: string;
  yTicks: { y: number; value: number }[];
  xTicks: { x: number; day: string }[];
  /** Longest stretch without a record, when it reaches 4 weeks. */
  stall: { x: number; width: number; weeks: number; from: string; to: string } | null;
  best: number;
}

/** Lays out a series of sessions exactly as the design draws the estimated-1RM chart. */
export function progressGeometry(series: ChartPoint[]): ProgressGeometry | null {
  const first = series[0];
  const last = series.at(-1);
  if (!first || !last) return null;

  const values = series.map((p) => p.value);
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

  const points = series.map((p, i) => ({ ...p, highlight: i === 0 || p.highlight, x: x(p.date), y: y(p.value) }));
  const marks = points.filter((p) => p.highlight);
  const path =
    `M${marks[0]!.x.toFixed(1)} ${marks[0]!.y.toFixed(1)}` +
    marks.slice(1).map((p) => `H${p.x.toFixed(1)}V${p.y.toFixed(1)}`).join('') +
    `H${RIGHT}`;

  // Gaps between records, plus the open one since the last record.
  const stops = [...marks.map((p) => p.date), last.date];
  let stall: ProgressGeometry['stall'] = null;
  for (let i = 1; i < stops.length; i++) {
    const days = daysBetween(stops[i - 1]!, stops[i]!);
    if (days >= 28 && days / 7 > (stall?.weeks ?? 0)) {
      stall = { x: x(stops[i - 1]!), width: x(stops[i]!) - x(stops[i - 1]!), weeks: days / 7, from: stops[i - 1]!, to: stops[i]! };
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

export type Metric = 'e1rm' | 'weight' | 'volume' | 'reps';

interface Session {
  workoutId: string;
  date: string;
  volume: number;
  isRecord: boolean;
  top: { e1rm: number; weight_kg: number; reps: number } | null;
  sets: { type: string; weight_kg: number | null; reps: number | null }[];
}

/** Estimated 1RM per session; records are the all-time ones the timeline already marked. */
export const e1rmSeries = (sessions: Session[]): ChartPoint[] =>
  sessions.flatMap((s) => (s.top ? [{ key: s.workoutId, date: s.date, value: s.top.e1rm, highlight: s.isRecord, set: { weight_kg: s.top.weight_kg, reps: s.top.reps } }] : []));

/** Any metric per session. Outside the 1RM, a highlight is a new best within the series. */
export function metricSeries(sessions: Session[], metric: Metric): ChartPoint[] {
  if (metric === 'e1rm') return e1rmSeries(sessions);
  let best = -Infinity;
  return sessions.flatMap((s) => {
    const working = s.sets.filter((set) => set.type !== 'warmup');
    const field = metric === 'weight' ? 'weight_kg' : 'reps';
    const top = working.reduce<(typeof working)[number] | undefined>((best, set) => ((set[field] ?? 0) > (best?.[field] ?? 0) ? set : best), undefined);
    const value = metric === 'volume' ? s.volume : (top?.[field] ?? 0);
    if (value <= 0) return [];
    const highlight = value > best;
    best = Math.max(best, value);
    return [{ key: s.workoutId, date: s.date, value, highlight, set: metric === 'volume' || !top ? undefined : { weight_kg: top.weight_kg, reps: top.reps } }];
  });
}
