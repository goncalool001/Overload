export type Equipment = 'cable' | 'machine' | 'barbell' | 'dumbbell' | 'smith' | 'weighted' | 'assisted';

const BY_TAG: [RegExp, Equipment][] = [
  [/smith/i, 'smith'],
  [/cable/i, 'cable'],
  [/machine/i, 'machine'],
  [/barbell/i, 'barbell'],
  [/dumbbell/i, 'dumbbell'],
  [/weighted/i, 'weighted'],
  [/assisted/i, 'assisted'],
];

/**
 * Pull ups, chin ups and dips lift the body: Hevy logs only the load added
 * (weighted) or taken off (assisted). Other weighted moves, like a Russian
 * twist, do not lift the body and stay as logged.
 */
export function bodyLoad(title: string): 'weighted' | 'assisted' | null {
  if (!/\b(pull ?up|chin ?up|dip)\b/i.test(title)) return null;
  const equipment = equipmentOf(title);
  return equipment === 'weighted' || equipment === 'assisted' ? equipment : null;
}

/** Hevy names the equipment in brackets: "Lat Pulldown (Cable)" → cable. */
export function equipmentOf(title: string): Equipment | null {
  const tag = /\(([^)]+)\)\s*$/.exec(title)?.[1];
  return tag ? (BY_TAG.find(([re]) => re.test(tag))?.[1] ?? null) : null;
}
