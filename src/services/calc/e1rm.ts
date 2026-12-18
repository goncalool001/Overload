import type { RawSet } from '@/types/training';

/** Above this many reps Epley overestimates, so those sets are only a fallback. */
export const MAX_RELIABLE_REPS = 12;

export interface LoadedSet {
  weight_kg: number;
  reps: number;
  rpe: number | null;
}

export interface TopSet extends LoadedSet {
  e1rm: number;
}

/** Estimated 1RM (Epley), unrounded: screens round, the maths does not. */
export const epley = (weightKg: number, reps: number): number => weightKg * (1 + reps / 30);

/**
 * Working sets with a load: the only ones that count for strength.
 * Warm-ups and dropsets never do; a `failure` set is a working set taken to failure.
 */
export function loadedSets(sets: RawSet[]): LoadedSet[] {
  return sets.flatMap((s) =>
    (s.type === 'normal' || s.type === 'failure') && s.weight_kg && s.reps && s.weight_kg > 0 && s.reps > 0
      ? [{ weight_kg: s.weight_kg, reps: s.reps, rpe: s.rpe }]
      : [],
  );
}

/**
 * The set that defines a session's estimated 1RM, or null when nothing was
 * loaded (bodyweight, cardio). Sets above 12 reps only count when the session
 * has no set of 12 or fewer.
 */
export function topSet(sets: RawSet[]): TopSet | null {
  const loaded = loadedSets(sets);
  const reliable = loaded.filter((s) => s.reps <= MAX_RELIABLE_REPS);
  let best: TopSet | null = null;
  for (const s of reliable.length ? reliable : loaded) {
    const e1rm = epley(s.weight_kg, s.reps);
    if (!best || e1rm > best.e1rm) best = { ...s, e1rm };
  }
  return best;
}
