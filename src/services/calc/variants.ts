/** "Lat Pulldown - Close Grip (Cable)" → "lat pulldown": the movement without grip or equipment. */
export const movementOf = (title: string): string =>
  title
    .replace(/\s*\([^)]*\)\s*$/, '')
    .split(' - ')[0]!
    .trim()
    .toLowerCase();

export interface VariantSuggestion {
  /** The variant done most: the one the other would count as. */
  main: string;
  variant: string;
}

/**
 * Pairs worth asking about: the same movement with another grip or on other
 * equipment. Only suggestions: nothing is merged until the user says so,
 * because two machines rarely share a scale.
 */
export function suggestVariants(setsByExercise: Map<string, number>): VariantSuggestion[] {
  const byMovement = new Map<string, string[]>();
  for (const title of setsByExercise.keys()) {
    // Assistance weight is not a load, so an assisted variant can never share a 1RM.
    if (/\(assisted\)/i.test(title)) continue;
    byMovement.set(movementOf(title), [...(byMovement.get(movementOf(title)) ?? []), title]);
  }
  const sets = (title: string) => setsByExercise.get(title) ?? 0;
  return [...byMovement.values()]
    .filter((titles) => titles.length > 1)
    .flatMap((titles) => {
      const [main, ...rest] = [...titles].sort((a, b) => sets(b) - sets(a) || a.localeCompare(b));
      return rest.map((variant) => ({ main: main!, variant }));
    })
    .sort((a, b) => sets(b.main) + sets(b.variant) - (sets(a.main) + sets(a.variant)));
}
