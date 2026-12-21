import type { HevyEventsPage, HevyWorkoutsPage } from '../src/types/hevy';
import type { HevyApi } from './_sync.js';

/**
 * The only place that talks to Hevy with the key. Vercel functions and the
 * Vite dev server both go through here, so the key never reaches a browser.
 */
const BASE = 'https://api.hevyapp.com/v1';

/** Hevy's own page-size ceilings (a larger pageSize is a 400). */
const RESOURCES: Record<string, { path: string; pageSize: number; cache: string }> = {
  workouts: { path: 'workouts', pageSize: 10, cache: 'no-store' },
  events: { path: 'workouts/events', pageSize: 10, cache: 'no-store' },
  templates: { path: 'exercise_templates', pageSize: 100, cache: 'private, max-age=86400' },
  measurements: { path: 'body_measurements', pageSize: 10, cache: 'no-store' },
};

export interface ProxyResult {
  status: number;
  body: unknown;
  cache?: string;
}

const fail = (status: number, error: string): ProxyResult => ({ status, body: { error } });

/** One page of a Hevy list. `query` is untrusted: only `page` and `since` are read, and both are checked. */
export async function hevyPage(resource: string, query: Record<string, string | undefined>, key: string | undefined): Promise<ProxyResult> {
  const spec = RESOURCES[resource];
  if (!spec) return fail(404, 'unknown resource');
  if (!key) return fail(503, 'HEVY_API_KEY is not set');

  const page = Number(query.page ?? 1);
  if (!Number.isInteger(page) || page < 1) return fail(400, 'page must be a positive integer');
  const params = new URLSearchParams({ page: String(page), pageSize: String(spec.pageSize) });
  if (resource === 'events') {
    const since = Date.parse(query.since ?? '');
    if (Number.isNaN(since)) return fail(400, 'since must be an ISO date');
    params.set('since', new Date(since).toISOString());
  }

  let res: Response;
  try {
    res = await fetch(`${BASE}/${spec.path}?${params}`, { headers: { 'api-key': key, accept: 'application/json' } });
  } catch {
    return fail(502, 'Hevy is unreachable');
  }
  // Hevy answers 429 with an empty body and no Retry-After: its window is 5 minutes.
  if (res.status === 429) return fail(429, 'Hevy rate limit reached: try again in 5 minutes');
  // A rejected key is our misconfiguration, not the caller's session.
  if (res.status === 401) return fail(502, 'Hevy rejected the API key');
  if (!res.ok) return fail(502, `Hevy answered ${res.status}`);
  return { status: 200, body: await res.json(), cache: spec.cache };
}

/** Hevy for server code (the cron): the same requests as the proxy, failing loudly. */
export function hevyApiWithKey(key: string): HevyApi {
  const get = async <T,>(resource: string, query: Record<string, string>): Promise<T> => {
    const result = await hevyPage(resource, query, key);
    if (result.status !== 200) throw new Error((result.body as { error: string }).error);
    return result.body as T;
  };
  return {
    workouts: (page) => get<HevyWorkoutsPage>('workouts', { page: String(page) }),
    events: (since, page) => get<HevyEventsPage>('events', { since, page: String(page) }),
  };
}
