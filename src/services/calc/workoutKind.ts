import type { RawWorkout } from '@/types/training';

/** The routine a workout belongs to; each has one colour across the app. */
export type WorkoutKind = 'push' | 'pull' | 'lower' | 'compl' | 'full';

const BY_TITLE: [RegExp, WorkoutKind][] = [
  [/push/i, 'push'],
  [/pull/i, 'pull'],
  [/lower|legs/i, 'lower'],
  [/complementar/i, 'compl'],
  [/full body/i, 'full'],
];

export const kindFromTitle = (title: string): WorkoutKind | null => BY_TITLE.find(([re]) => re.test(title))?.[1] ?? null;

/**
 * Kind of every workout, by id. A title that names the routine decides. A
 * generic title ("Morning workout") takes the kind whose named workouts share
 * most of its exercises, or full body when no kind has the majority.
 */
export function workoutKinds(workouts: RawWorkout[]): Map<string, WorkoutKind> {
  const kinds = new Map<string, WorkoutKind>();
  const seenIn = new Map<string, Partial<Record<WorkoutKind, number>>>();
  const titlesOf = (w: RawWorkout) => new Set(w.exercises.map((e) => e.title));

  for (const w of workouts) {
    const kind = kindFromTitle(w.title);
    if (!kind) continue;
    kinds.set(w.id, kind);
    for (const title of titlesOf(w)) {
      const counts = seenIn.get(title) ?? {};
      counts[kind] = (counts[kind] ?? 0) + 1;
      seenIn.set(title, counts);
    }
  }

  for (const w of workouts) {
    if (kinds.has(w.id)) continue;
    const score: Partial<Record<WorkoutKind, number>> = {};
    let all = 0;
    for (const title of titlesOf(w)) {
      const counts = Object.entries(seenIn.get(title) ?? {}) as [WorkoutKind, number][];
      const total = counts.reduce((sum, [, n]) => sum + n, 0);
      for (const [kind, n] of counts) score[kind] = (score[kind] ?? 0) + n / total;
      if (total) all++;
    }
    const [best, points] = (Object.entries(score) as [WorkoutKind, number][]).sort((a, b) => b[1] - a[1])[0] ?? ['full', 0];
    kinds.set(w.id, points > all / 2 ? best : 'full');
  }
  return kinds;
}
