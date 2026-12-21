import type { VercelRequest, VercelResponse } from '@vercel/node';

// TEMPORARY: find why every function fails on Vercel. Remove once fixed.
export default async function handler(_req: VercelRequest, res: VercelResponse): Promise<void> {
  const out: Record<string, string> = { node: process.version, commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? '?' };
  const tryImport = async (name: string, load: () => Promise<unknown>) => {
    try {
      await load();
      out[name] = 'ok';
    } catch (e) {
      out[name] = String(e instanceof Error ? (e.stack ?? e.message) : e).slice(0, 600);
    }
  };
  await tryImport('firebase-admin/app', () => import('firebase-admin/app'));
  await tryImport('_admin', () => import('./_admin.js'));
  await tryImport('_sync', () => import('./_sync.js'));
  await tryImport('_hevy', () => import('./_hevy.js'));
  await tryImport('_auth', () => import('./_auth.js'));
  await tryImport('_serve', () => import('./_serve.js'));
  out.serviceAccountIsJson = (() => {
    try {
      return typeof JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT ?? '') === 'object' ? 'yes' : 'no';
    } catch {
      return process.env.FIREBASE_SERVICE_ACCOUNT ? 'no (not JSON)' : 'missing';
    }
  })();
  res.status(200).json(out);
}
