/** Calendar days are 'YYYY-MM-DD' strings; arithmetic goes through UTC so DST never shifts a day. */
const pad = (n: number) => String(n).padStart(2, '0');
const utc = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));

/** Local calendar day of an ISO timestamp (a timestamp without offset is already local). */
export function dayOf(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const daysBetween = (from: string, to: string): number => Math.round((utc(to) - utc(from)) / 86_400_000);

export const addDays = (day: string, n: number): string => new Date(utc(day) + n * 86_400_000).toISOString().slice(0, 10);

/** Monday of the week the day falls in. */
export const weekStart = (day: string): string => addDays(day, -((new Date(utc(day)).getUTCDay() + 6) % 7));
