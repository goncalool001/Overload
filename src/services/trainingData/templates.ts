import type { HevyMuscle, MuscleMap } from '@/services/calc/muscles';
import { fetchTemplates } from '@/services/trainingData/hevyClient';
import type { HevyTemplate } from '@/types/hevy';

const KEY = 'overload-templates';
/** Templates rarely change: once a month is plenty. */
const MAX_AGE_DAYS = 30;

/** Exercise title → muscles, in Hevy's own vocabulary. */
export const toMuscleMap = (templates: HevyTemplate[]): MuscleMap =>
  Object.fromEntries(
    templates.map((t) => [t.title, { primary: t.primary_muscle_group as HevyMuscle, secondary: t.secondary_muscle_groups as HevyMuscle[] }]),
  );

function readCache(): { at: number; map: MuscleMap } | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as { at: number; map: MuscleMap } | null;
  } catch {
    return null;
  }
}

/** The muscle map from Hevy's templates, cached in the browser; a stale copy beats none when Hevy is unreachable. */
export async function loadMuscleMap(now = Date.now()): Promise<MuscleMap> {
  const cached = readCache();
  if (cached && now - cached.at < MAX_AGE_DAYS * 86_400_000) return cached.map;
  try {
    const map = toMuscleMap(await fetchTemplates());
    localStorage.setItem(KEY, JSON.stringify({ at: now, map }));
    return map;
  } catch (error) {
    if (cached) return cached.map;
    throw error;
  }
}
