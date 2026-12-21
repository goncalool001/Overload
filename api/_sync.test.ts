import { describe, expect, it } from 'vitest';
import { EMPTY_SYNC_STATE, syncHevy, toRawWorkout, type HevyApi, type SyncState, type SyncStore } from './_sync';
import type { HevyEvent, HevyWorkout } from '@/types/hevy';

const workout = (id: string, updated_at: string, title = 'Pull'): HevyWorkout => ({
  id,
  title,
  description: null,
  start_time: '2026-12-15T06:59:00+00:00',
  end_time: '2026-12-15T07:46:00+00:00',
  updated_at,
  created_at: updated_at,
  exercises: [
    { index: 0, title: 'Lat Pulldown (Cable)', notes: null, exercise_template_id: 'T1', superset_id: null, sets: [{ index: 0, type: 'normal', weight_kg: 73, reps: 12, distance_meters: null, duration_seconds: null, rpe: 10 }] },
  ],
});

/** A Hevy with `perPage` items a page, newest first, that counts its requests. */
function fakeHevy(workouts: HevyWorkout[], events: HevyEvent[] = [], perPage = 2) {
  const calls: string[] = [];
  const page = <T,>(items: T[], n: number) => ({ page: n, page_count: Math.ceil(items.length / perPage), slice: items.slice((n - 1) * perPage, n * perPage) });
  const stamp = (e: HevyEvent) => (e.type === 'updated' ? e.workout.updated_at : e.deleted_at);
  const api: HevyApi = {
    async workouts(n) {
      calls.push(`workouts ${n}`);
      const p = page(workouts, n);
      return { page: p.page, page_count: p.page_count, workouts: p.slice };
    },
    async events(since, n) {
      calls.push(`events ${since} ${n}`);
      const p = page(events.filter((e) => stamp(e) >= since).sort((a, b) => stamp(b).localeCompare(stamp(a))), n);
      return { page: p.page, page_count: p.page_count, events: p.slice };
    },
  };
  return { api, calls };
}

function memoryStore(initial: HevyWorkout[] = [], state: SyncState = EMPTY_SYNC_STATE) {
  const items = new Map(initial.map((w) => [w.id, w]));
  const store: SyncStore = {
    getState: async () => state,
    setState: async (next) => void (state = next),
    ids: async () => [...items.keys()],
    upsert: async (list) => list.forEach((w) => items.set(w.id, w)),
    remove: async (ids) => ids.forEach((id) => items.delete(id)),
  };
  return { store, items, state: () => state };
}

const NOW = '2026-12-18T17:00:00Z';

describe('syncHevy', () => {
  const history = ['e', 'd', 'c', 'b', 'a'].map((id, i) => workout(id, `2026-12-1${5 - i}T08:00:00.000Z`));

  it('reads every page the first time and remembers the newest change', async () => {
    const { api, calls } = fakeHevy(history);
    const s = memoryStore();
    expect(await syncHevy(api, s.store, NOW)).toEqual({ mode: 'full', upserted: 5, removed: 0 });
    expect(calls).toEqual(['workouts 1', 'workouts 2', 'workouts 3']);
    expect([...s.items.keys()].sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(s.state()).toEqual({ lastEventAt: '2026-12-15T08:00:00.000Z', lastFullSyncAt: NOW, lastSyncAt: NOW });
  });

  it('drops stored workouts that Hevy no longer has on a full sync', async () => {
    const s = memoryStore([workout('ghost', '2026-01-01T00:00:00.000Z')]);
    expect(await syncHevy(fakeHevy(history).api, s.store, NOW)).toMatchObject({ removed: 1 });
    expect(s.items.has('ghost')).toBe(false);
  });

  it('afterwards only asks for events, upserting edits and removing deletions by id', async () => {
    const events: HevyEvent[] = [
      { type: 'updated', workout: workout('e', '2026-12-16T09:00:00.000Z', 'Pull (edited)') },
      { type: 'updated', workout: workout('f', '2026-12-17T07:00:00.000Z', 'Push') },
      { type: 'deleted', id: 'a', deleted_at: '2026-12-17T08:00:00.000Z' },
    ];
    const { api, calls } = fakeHevy(history, events);
    const s = memoryStore(history, { lastEventAt: '2026-12-15T08:00:00.000Z', lastFullSyncAt: NOW, lastSyncAt: NOW });
    expect(await syncHevy(api, s.store, '2026-12-18T18:00:00Z')).toEqual({ mode: 'incremental', upserted: 2, removed: 1 });
    expect(calls).toEqual(['events 2026-12-15T08:00:00.000Z 1', 'events 2026-12-15T08:00:00.000Z 2']);
    expect(s.items.get('e')!.title).toBe('Pull (edited)');
    expect(s.items.has('f')).toBe(true);
    expect(s.items.has('a')).toBe(false);
    expect(s.state()).toEqual({ lastEventAt: '2026-12-17T08:00:00.000Z', lastFullSyncAt: NOW, lastSyncAt: '2026-12-18T18:00:00Z' });
  });

  it('lets the newest event win when a workout was edited and then deleted', async () => {
    const events: HevyEvent[] = [
      { type: 'updated', workout: workout('b', '2026-12-16T09:00:00.000Z') },
      { type: 'deleted', id: 'b', deleted_at: '2026-12-16T10:00:00.000Z' },
    ];
    const s = memoryStore(history, { ...EMPTY_SYNC_STATE, lastEventAt: '2026-12-15T08:00:00.000Z', lastFullSyncAt: NOW });
    await syncHevy(fakeHevy(history, events).api, s.store, NOW);
    expect(s.items.has('b')).toBe(false);
  });

  it('changes nothing when there is nothing new', async () => {
    const s = memoryStore(history, { ...EMPTY_SYNC_STATE, lastEventAt: '2026-12-15T08:00:00.000Z', lastFullSyncAt: NOW });
    expect(await syncHevy(fakeHevy(history).api, s.store, NOW)).toEqual({ mode: 'incremental', upserted: 0, removed: 0 });
    expect(s.state().lastEventAt).toBe('2026-12-15T08:00:00.000Z');
    expect(s.items.size).toBe(5);
  });

  it('can be forced to read everything again', async () => {
    const { api, calls } = fakeHevy(history);
    const s = memoryStore(history, { ...EMPTY_SYNC_STATE, lastEventAt: '2026-12-15T08:00:00.000Z' });
    expect(await syncHevy(api, s.store, NOW, { full: true })).toMatchObject({ mode: 'full' });
    expect(calls[0]).toBe('workouts 1');
  });
});

describe('toRawWorkout', () => {
  it('keeps what the app models and turns Hevy nulls into empty text', () => {
    const raw = toRawWorkout(workout('e', '2026-12-16T09:00:00.000Z'));
    expect(raw).toMatchObject({ id: 'e', description: '', start_time: '2026-12-15T06:59:00+00:00' });
    expect(raw.exercises[0]).toMatchObject({ notes: '', exercise_template_id: 'T1' });
    expect('updated_at' in raw).toBe(false);
  });
});
