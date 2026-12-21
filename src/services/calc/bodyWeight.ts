/** A weigh-in, as Hevy's body measurements give it. */
export interface WeighIn {
  date: string;
  weight_kg: number;
}

/**
 * Body weight on a day: the latest weigh-in on or before it. Days before the
 * first weigh-in borrow the first one: close enough for a 1RM, and better
 * than leaving the body out.
 */
export function bodyWeightOn(weighIns: WeighIn[], day: string): number | null {
  let found: number | null = weighIns[0]?.weight_kg ?? null;
  for (const w of weighIns) {
    if (w.date > day) break;
    found = w.weight_kg;
  }
  return found;
}
