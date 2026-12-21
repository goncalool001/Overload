import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireOwner } from './_auth.js';
import { hevyPage } from './_hevy.js';

/** Shared body of the /api/hevy/* functions: owner only, GET only, one Hevy page out. */
export async function serveHevy(req: VercelRequest, res: VercelResponse, resource: string): Promise<void> {
  if (req.method !== 'GET') return void res.status(405).json({ error: 'GET only' });
  const owner = await requireOwner(req.headers.authorization);
  if ('error' in owner) return void res.status(owner.status).json({ error: owner.error });

  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const result = await hevyPage(resource, { page: one(req.query.page), since: one(req.query.since) }, process.env.HEVY_API_KEY);
  res.setHeader('Cache-Control', result.cache ?? 'no-store');
  res.status(result.status).json(result.body);
}
