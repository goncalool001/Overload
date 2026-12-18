import { daysBetween } from '@/utils/date';

const DAYS_PER_MONTH = 30.44;
/** Fewer sessions than this say nothing about a pace. */
export const MIN_TREND_POINTS = 4;

/** Least-squares slope of a dated series, per month; null with too few points or a single day. */
export function monthlyPace(points: { date: string; value: number }[]): number | null {
  if (points.length < MIN_TREND_POINTS) return null;
  const xs = points.map((p) => daysBetween(points[0]!.date, p.date));
  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
  const meanY = points.reduce((a, p) => a + p.value, 0) / points.length;
  const spread = xs.reduce((a, x) => a + (x - meanX) ** 2, 0);
  if (spread === 0) return null;
  const slope = xs.reduce((a, x, i) => a + (x - meanX) * (points[i]!.value - meanY), 0) / spread;
  return slope * DAYS_PER_MONTH;
}

export { DAYS_PER_MONTH };
