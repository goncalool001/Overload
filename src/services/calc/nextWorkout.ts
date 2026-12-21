import type { WorkoutKind } from '@/services/calc/workoutKind';

/**
 * The routine that usually comes next: what most often followed the last
 * workout's routine in `history` (oldest first). A tie goes to the one done
 * least recently. Null with no history or nothing ever followed it.
 */
export function nextKind(history: WorkoutKind[]): WorkoutKind | null {
  const last = history.at(-1);
  if (!last) return null;
  const after = new Map<WorkoutKind, number>();
  for (let i = 1; i < history.length; i++) {
    if (history[i - 1] === last) after.set(history[i]!, (after.get(history[i]!) ?? 0) + 1);
  }
  const lastSeen = (kind: WorkoutKind) => history.lastIndexOf(kind);
  return [...after].sort((a, b) => b[1] - a[1] || lastSeen(a[0]) - lastSeen(b[0]))[0]?.[0] ?? null;
}
