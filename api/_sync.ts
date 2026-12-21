import type { HevyEvent, HevyEventsPage, HevyWorkout, HevyWorkoutsPage } from '../src/types/hevy';
import type { RawWorkout } from '../src/types/training';

// Lives in api/ because the cron runs it too; the browser imports it from here. Type-only imports from src/ vanish at runtime.

/** Hevy, as the sync needs it. The browser reaches it through /api/hevy, the cron directly. */
export interface HevyApi {
  workouts(page: number): Promise<HevyWorkoutsPage>;
  events(since: string, page: number): Promise<HevyEventsPage>;
}

export interface SyncState {
  /** Hevy's own timestamp of the newest change already stored; the next sync asks for events since then. */
  lastEventAt: string | null;
  lastFullSyncAt: string | null;
  /** When a sync last finished, from the browser or the cron. */
  lastSyncAt: string | null;
}

export const EMPTY_SYNC_STATE: SyncState = { lastEventAt: null, lastFullSyncAt: null, lastSyncAt: null };

/** Where the raw workouts live: Firestore, or the browser in local mode. */
export interface SyncStore {
  getState(): Promise<SyncState>;
  setState(state: SyncState): Promise<void>;
  ids(): Promise<string[]>;
  upsert(workouts: HevyWorkout[]): Promise<void>;
  remove(ids: string[]): Promise<void>;
}

export interface SyncResult {
  mode: 'full' | 'incremental';
  upserted: number;
  removed: number;
}

/** Pages fetched side by side: 1,000 requests per 5 minutes is Hevy's limit, a full history is a few dozen. */
const PARALLEL = 5;

async function allPages<T>(first: (page: number) => Promise<{ page_count: number } & T>): Promise<T[]> {
  const head = await first(1);
  const pages: T[] = [head];
  for (let next = 2; next <= head.page_count; next += PARALLEL) {
    const batch = Array.from({ length: Math.min(PARALLEL, head.page_count - next + 1) }, (_, i) => first(next + i));
    pages.push(...(await Promise.all(batch)));
  }
  return pages;
}

const newest = (stamps: (string | null)[]): string | null =>
  stamps.reduce<string | null>((max, s) => (s && (!max || Date.parse(s) > Date.parse(max)) ? s : max), null);

/**
 * Brings the store in line with Hevy. The first run (or `full`) reads every
 * workout and drops stored ones Hevy no longer has. Later runs only ask for
 * the events since the last one: created and edited workouts are upserted by
 * id, deleted ones removed. Running it twice changes nothing.
 */
export async function syncHevy(api: HevyApi, store: SyncStore, now: string, options: { full?: boolean } = {}): Promise<SyncResult> {
  const state = await store.getState();

  if (options.full || !state.lastEventAt) {
    const workouts = (await allPages((page) => api.workouts(page))).flatMap((p) => p.workouts);
    const kept = new Set(workouts.map((w) => w.id));
    const gone = (await store.ids()).filter((id) => !kept.has(id));
    await store.upsert(workouts);
    await store.remove(gone);
    await store.setState({ lastEventAt: newest(workouts.map((w) => w.updated_at)) ?? state.lastEventAt, lastFullSyncAt: now, lastSyncAt: now });
    return { mode: 'full', upserted: workouts.length, removed: gone.length };
  }

  const since = state.lastEventAt;
  const events = (await allPages((page) => api.events(since, page))).flatMap((p) => p.events);
  // Hevy lists the newest first. Keep only the last word on each workout.
  const latest = new Map<string, HevyEvent>();
  for (const event of events) {
    const id = event.type === 'updated' ? event.workout.id : event.id;
    if (!latest.has(id)) latest.set(id, event);
  }
  const updated = [...latest.values()].flatMap((e) => (e.type === 'updated' ? [e.workout] : []));
  const deleted = [...latest.values()].flatMap((e) => (e.type === 'deleted' ? [e.id] : []));
  await store.upsert(updated);
  await store.remove(deleted);
  await store.setState({
    lastEventAt: newest([since, ...events.map((e) => (e.type === 'updated' ? e.workout.updated_at : e.deleted_at))]),
    lastFullSyncAt: state.lastFullSyncAt,
    lastSyncAt: now,
  });
  return { mode: 'incremental', upserted: updated.length, removed: deleted.length };
}

/** The part of a Hevy workout the app models, with Hevy's nulls made plain. */
export function toRawWorkout(w: HevyWorkout): RawWorkout {
  return {
    id: w.id,
    title: w.title,
    description: w.description ?? '',
    start_time: w.start_time,
    end_time: w.end_time,
    exercises: w.exercises.map((e) => ({
      index: e.index,
      title: e.title,
      notes: e.notes ?? '',
      exercise_template_id: e.exercise_template_id,
      superset_id: e.superset_id,
      sets: e.sets.map((s) => ({
        index: s.index,
        type: s.type,
        weight_kg: s.weight_kg,
        reps: s.reps,
        distance_meters: s.distance_meters,
        duration_seconds: s.duration_seconds,
        rpe: s.rpe,
      })),
    })),
  };
}
