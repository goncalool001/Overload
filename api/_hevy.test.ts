import { afterEach, describe, expect, it, vi } from 'vitest';
import { hevyPage } from './_hevy';

const respond = (status: number, body: unknown = {}) =>
  vi.fn(async (_url: string, _init?: RequestInit) => new Response(status === 429 ? '' : JSON.stringify(body), { status }));

afterEach(() => vi.unstubAllGlobals());

describe('hevyPage', () => {
  it('asks Hevy for one page at its largest size, with the key in the api-key header', async () => {
    const fetch = respond(200, { page: 2, page_count: 21, workouts: [] });
    vi.stubGlobal('fetch', fetch);
    const result = await hevyPage('workouts', { page: '2' }, 'secret');
    expect(fetch).toHaveBeenCalledWith('https://api.hevyapp.com/v1/workouts?page=2&pageSize=10', { headers: { 'api-key': 'secret', accept: 'application/json' } });
    expect(result).toEqual({ status: 200, body: { page: 2, page_count: 21, workouts: [] }, cache: 'no-store' });
  });

  it('passes a checked `since` to the events list and caches templates', async () => {
    const fetch = respond(200);
    vi.stubGlobal('fetch', fetch);
    await hevyPage('events', { since: '2026-12-15T08:00:00.000Z' }, 'secret');
    expect(fetch.mock.calls[0]![0]).toBe('https://api.hevyapp.com/v1/workouts/events?page=1&pageSize=10&since=2026-12-15T08%3A00%3A00.000Z');
    expect((await hevyPage('templates', {}, 'secret')).cache).toBe('private, max-age=86400');
    expect(fetch.mock.calls[1]![0]).toBe('https://api.hevyapp.com/v1/exercise_templates?page=1&pageSize=100');
  });

  it('refuses bad input without calling Hevy', async () => {
    const fetch = respond(200);
    vi.stubGlobal('fetch', fetch);
    expect((await hevyPage('users', {}, 'secret')).status).toBe(404);
    expect((await hevyPage('workouts', { page: '0' }, 'secret')).status).toBe(400);
    expect((await hevyPage('workouts', { page: '1&pageSize=999' }, 'secret')).status).toBe(400);
    expect((await hevyPage('events', { since: 'yesterday' }, 'secret')).status).toBe(400);
    expect((await hevyPage('workouts', {}, undefined)).status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('never passes Hevy errors through as the caller\'s own', async () => {
    vi.stubGlobal('fetch', respond(401));
    expect(await hevyPage('workouts', {}, 'wrong')).toEqual({ status: 502, body: { error: 'Hevy rejected the API key' } });
    vi.stubGlobal('fetch', respond(429));
    expect((await hevyPage('workouts', {}, 'secret')).status).toBe(429);
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))));
    expect((await hevyPage('workouts', {}, 'secret')).status).toBe(502);
  });
});

describe('hevyApiWithKey', () => {
  it('returns Hevy pages and throws on any error', async () => {
    const { hevyApiWithKey } = await import('./_hevy');
    vi.stubGlobal('fetch', respond(200, { page: 1, page_count: 1, events: [] }));
    expect(await hevyApiWithKey('secret').events('2026-12-15T08:00:00.000Z', 1)).toEqual({ page: 1, page_count: 1, events: [] });
    vi.stubGlobal('fetch', respond(401));
    await expect(hevyApiWithKey('wrong').workouts(1)).rejects.toThrow('Hevy rejected the API key');
  });
});
