import type { HevyApi } from '../../../api/_sync';
import { auth } from '@/firebase';
import type { WeighIn } from '@/services/calc/bodyWeight';
import type { HevyEventsPage, HevyTemplate, HevyTemplatesPage, HevyWorkoutsPage } from '@/types/hevy';

async function get<T>(resource: string, params: Record<string, string | number>): Promise<T> {
  const query = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  // The deployed proxy only answers the owner's session; the local dev server ignores it.
  const token = await auth?.currentUser?.getIdToken();
  const res = await fetch(`/api/hevy/${resource}?${query}`, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
  if (!res.ok) {
    const detail = await res.json().then((b: { error?: string }) => b.error, () => undefined);
    throw new Error(detail ?? `Hevy proxy answered ${res.status}`);
  }
  return (await res.json()) as T;
}

/** Hevy through our own /api proxy: the key stays on the server. */
export const hevyClient: HevyApi = {
  workouts: (page) => get<HevyWorkoutsPage>('workouts', { page }),
  events: (since, page) => get<HevyEventsPage>('events', { since, page }),
};

/** Every exercise template, Hevy's own and the user's custom ones. */
export async function fetchTemplates(): Promise<HevyTemplate[]> {
  const first = await get<HevyTemplatesPage>('templates', { page: 1 });
  const rest = await Promise.all(Array.from({ length: Math.max(0, first.page_count - 1) }, (_, i) => get<HevyTemplatesPage>('templates', { page: i + 2 })));
  return [first, ...rest].flatMap((p) => p.exercise_templates);
}

/** Every weigh-in logged in Hevy, oldest first. */
export async function fetchWeighIns(): Promise<WeighIn[]> {
  type Page = { page_count: number; body_measurements: { date: string; weight_kg: number | null }[] };
  const first = await get<Page>('measurements', { page: 1 });
  const rest = await Promise.all(Array.from({ length: Math.max(0, first.page_count - 1) }, (_, i) => get<Page>('measurements', { page: i + 2 })));
  return [first, ...rest]
    .flatMap((p) => p.body_measurements)
    .flatMap((m) => (m.weight_kg ? [{ date: m.date, weight_kg: m.weight_kg }] : []))
    .sort((a, b) => a.date.localeCompare(b.date));
}
