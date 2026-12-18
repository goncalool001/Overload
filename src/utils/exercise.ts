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

/** Hevy names the equipment in brackets: "Lat Pulldown (Cable)" → cable. */
export function equipmentOf(title: string): Equipment | null {
  const tag = /\(([^)]+)\)\s*$/.exec(title)?.[1];
  return tag ? (BY_TAG.find(([re]) => re.test(tag))?.[1] ?? null) : null;
}
