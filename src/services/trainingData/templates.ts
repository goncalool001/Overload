import type { HevyMuscle, MuscleMap } from '@/services/calc/muscles';
import { fetchTemplates } from '@/services/trainingData/hevyClient';
import type { HevyTemplate } from '@/types/hevy';

// v2 holds images too; an older cache is simply ignored.
const KEY = 'overload-templates-v2';
/** Templates rarely change: once a month is plenty. */
const MAX_AGE_DAYS = 30;

export interface TemplateInfo {
  /** Exercise title → muscles, in Hevy's own vocabulary. */
  muscles: MuscleMap;
  /** Exercise title → Hevy's still image of it. */
  images: Record<string, string>;
}

export const fromTemplates = (templates: HevyTemplate[]): TemplateInfo => ({
  muscles: Object.fromEntries(
    templates.map((t) => [t.title, { primary: t.primary_muscle_group as HevyMuscle, secondary: t.secondary_muscle_groups as HevyMuscle[] }]),
  ),
  images: Object.fromEntries(templates.flatMap((t) => (t.thumbnail_url ? [[t.title, t.thumbnail_url]] : []))),
});

function readCache(): { at: number; info: TemplateInfo } | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as { at: number; info: TemplateInfo } | null;
  } catch {
    return null;
  }
}

/** Muscles and images from Hevy's templates, cached in the browser; a stale copy beats none when Hevy is unreachable. */
export async function loadTemplates(now = Date.now()): Promise<TemplateInfo> {
  const cached = readCache();
  if (cached && now - cached.at < MAX_AGE_DAYS * 86_400_000) return cached.info;
  try {
    const info = fromTemplates(await fetchTemplates());
    localStorage.setItem(KEY, JSON.stringify({ at: now, info }));
    return info;
  } catch (error) {
    if (cached) return cached.info;
    throw error;
  }
}
