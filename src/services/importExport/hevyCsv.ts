import { csvRecords } from '@/services/importExport/csv';
import type { RawExercise, RawWorkout, SetType } from '@/types/training';

export interface ImportError {
  /** 1-based line in the file (header = 1). */
  line: number;
  message: string;
}

export interface HevyCsvResult {
  workouts: RawWorkout[];
  errors: ImportError[];
}

const COLUMNS = ['title', 'start_time', 'end_time', 'exercise_title', 'set_index', 'set_type', 'weight_kg', 'reps'];
const SET_TYPES: readonly string[] = ['normal', 'warmup', 'dropset', 'failure'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** "Dec 16, 2026, 7:07 AM" → "2026-12-16T07:07:00" (wall-clock, no offset). */
export function parseHevyDate(text: string): string | null {
  const m = /^([A-Za-z]{3})[a-z]* (\d{1,2}), (\d{4}), (\d{1,2}):(\d{2}) ([AP]M)$/.exec(text.trim());
  if (!m) return null;
  const month = MONTHS.indexOf(m[1]!.toLowerCase());
  if (month < 0) return null;
  const hour = (Number(m[4]) % 12) + (m[6] === 'PM' ? 12 : 0);
  const pad = (n: number | string) => String(n).padStart(2, '0');
  return `${m[3]}-${pad(month + 1)}-${pad(m[2]!)}T${pad(hour)}:${m[5]}:00`;
}

const num = (text: string | undefined): number | null => {
  if (!text) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
};

/**
 * Parses Hevy's `workouts.csv` export (one row per set) into raw workouts.
 * Bad rows are reported and skipped; nothing throws.
 */
export function parseHevyCsv(text: string): HevyCsvResult {
  const records = csvRecords(text);
  const errors: ImportError[] = [];
  const first = records[0];
  if (!first) return { workouts: [], errors: [{ line: 1, message: 'empty file' }] };
  const missing = COLUMNS.filter((c) => !(c in first));
  if (missing.length) return { workouts: [], errors: [{ line: 1, message: `missing columns: ${missing.join(', ')}` }] };

  const byStart = new Map<string, RawWorkout>();
  let exercise: RawExercise | undefined;
  let workout: RawWorkout | undefined;

  records.forEach((r, i) => {
    const line = i + 2;
    const start = parseHevyDate(r.start_time ?? '');
    if (!start) return void errors.push({ line, message: `bad start_time "${r.start_time}"` });
    if (!SET_TYPES.includes(r.set_type ?? '')) return void errors.push({ line, message: `bad set_type "${r.set_type}"` });
    if (!r.exercise_title) return void errors.push({ line, message: 'missing exercise_title' });

    if (workout?.start_time !== start) {
      workout = byStart.get(start);
      exercise = undefined;
      if (!workout) {
        workout = {
          id: `csv-${start.slice(0, 16)}`,
          title: r.title ?? '',
          description: r.description ?? '',
          start_time: start,
          end_time: parseHevyDate(r.end_time ?? '') ?? start,
          exercises: [],
        };
        byStart.set(start, workout);
      }
    }
    const setIndex = num(r.set_index) ?? 0;
    // A repeated title with set_index back at 0 is the same exercise done again later.
    if (!exercise || exercise.title !== r.exercise_title || setIndex === 0) {
      exercise = {
        index: workout.exercises.length,
        title: r.exercise_title,
        notes: r.exercise_notes ?? '',
        exercise_template_id: null,
        superset_id: num(r.superset_id),
        sets: [],
      };
      workout.exercises.push(exercise);
    }
    const km = num(r.distance_km);
    exercise.sets.push({
      index: setIndex,
      type: r.set_type as SetType,
      weight_kg: num(r.weight_kg),
      reps: num(r.reps),
      distance_meters: km === null ? null : Math.round(km * 1000),
      duration_seconds: num(r.duration_seconds),
      rpe: num(r.rpe),
    });
  });

  const workouts = [...byStart.values()].sort((a, b) => a.start_time.localeCompare(b.start_time));
  return { workouts, errors };
}

/** Same title and same start minute = same workout, whether it came from the API or a CSV. */
export const workoutKey = (w: RawWorkout): string =>
  `${w.title.trim().toLowerCase()}|${Math.floor(Date.parse(w.start_time) / 60000)}`;

/** Splits an import into what is new and what is already stored. */
export function dedupeImport(existing: RawWorkout[], incoming: RawWorkout[]) {
  const seen = new Set(existing.map(workoutKey));
  const fresh: RawWorkout[] = [];
  const duplicates: RawWorkout[] = [];
  for (const w of incoming) (seen.has(workoutKey(w)) ? duplicates : fresh).push(w);
  return { fresh, duplicates };
}
