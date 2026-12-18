import { epley } from '@/services/calc/e1rm';
import type { DerivedTraining } from '@/services/derive/deriveTraining';
import type { RawWorkout } from '@/types/training';
import { dayOf } from '@/utils/date';

export type ExportRow = Record<
  'date' | 'workout' | 'kind' | 'exercise' | 'set_type',
  string
> &
  Record<'set_index' | 'weight_kg' | 'reps' | 'rpe' | 'distance_m' | 'duration_s' | 'e1rm_kg' | 'session_e1rm_kg', number | null> & {
    /** The session set a record for this exercise. */
    record: boolean;
  };

const round1 = (n: number) => Math.round(n * 10) / 10;

/** One row per set, with the derived columns, ready for Excel or Power BI. Oldest first. */
export function exportRows(workouts: RawWorkout[], training: DerivedTraining, groups: Record<string, string> = {}): ExportRow[] {
  const kindOf = new Map(training.workouts.map((w) => [w.id, w.kind]));
  const sessionOf = new Map(training.exercises.flatMap((e) => e.timeline.map((s) => [`${s.workoutId}|${e.name}`, s] as const)));
  return [...workouts]
    .sort((a, b) => a.start_time.localeCompare(b.start_time))
    .flatMap((w) =>
      w.exercises.flatMap((e) => {
        const session = sessionOf.get(`${w.id}|${groups[e.title] ?? e.title}`);
        return e.sets.map((s) => ({
          date: dayOf(w.start_time),
          workout: w.title,
          kind: kindOf.get(w.id) ?? '',
          exercise: e.title,
          set_index: s.index,
          set_type: s.type,
          weight_kg: s.weight_kg,
          reps: s.reps,
          rpe: s.rpe,
          distance_m: s.distance_meters,
          duration_s: s.duration_seconds,
          e1rm_kg: s.type !== 'warmup' && s.type !== 'dropset' && s.weight_kg && s.reps ? round1(epley(s.weight_kg, s.reps)) : null,
          session_e1rm_kg: session?.top ? round1(session.top.e1rm) : null,
          record: Boolean(session?.isRecord),
        }));
      }),
    );
}

/** RFC 4180 text with a header row; `;` when the decimal mark is a comma, as Excel expects. */
export function toCsv(rows: ExportRow[], delimiter = ','): string {
  const first = rows[0];
  if (!first) return '';
  const cell = (value: unknown) => {
    const text = value === null ? '' : String(value);
    return /["\n\r,;]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  const header = Object.keys(first) as (keyof ExportRow)[];
  return [header.join(delimiter), ...rows.map((r) => header.map((k) => cell(r[k])).join(delimiter))].join('\r\n') + '\r\n';
}
