import type { RawSet, RawWorkout, SetType } from '@/types/training';

/** "73x12" → a normal set; "36x10w" warm-up, "50x8d" dropset, "x15" bodyweight. */
export function set(spec: string, index = 0): RawSet {
  const m = /^(\d+(?:\.\d+)?)?x(\d+)([wdf])?(?:@(\d+(?:\.\d+)?))?$/.exec(spec);
  if (!m) throw new Error(`bad set spec "${spec}"`);
  const type: SetType = m[3] === 'w' ? 'warmup' : m[3] === 'd' ? 'dropset' : m[3] === 'f' ? 'failure' : 'normal';
  return {
    index,
    type,
    weight_kg: m[1] ? Number(m[1]) : null,
    reps: Number(m[2]),
    distance_meters: null,
    duration_seconds: null,
    rpe: m[4] ? Number(m[4]) : null,
  };
}

export const sets = (specs: string): RawSet[] => specs.split(' ').map(set);

/** workout('2026-12-15', { 'Lat Pulldown (Cable)': '73x12 73x10' }) */
export function workout(day: string, exercises: Record<string, string>, title = 'Pull'): RawWorkout {
  return {
    id: `w-${day}`,
    title,
    description: '',
    start_time: `${day}T07:00:00`,
    end_time: `${day}T08:00:00`,
    exercises: Object.entries(exercises).map(([name, specs], index) => ({
      index,
      title: name,
      notes: '',
      exercise_template_id: null,
      superset_id: null,
      sets: sets(specs),
    })),
  };
}
