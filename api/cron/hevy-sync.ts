import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, type Firestore, type WriteBatch } from 'firebase-admin/firestore';
import type { HevyWorkout } from '../../src/types/hevy';
import { adminApp } from '../_admin.js';
import { hevyApiWithKey } from '../_hevy.js';
import { EMPTY_SYNC_STATE, syncHevy, type SyncState, type SyncStore } from '../_sync.js';

/** Firestore allows 500 writes a batch. */
const BATCH = 400;

/** The same layout as the browser's store (src/services/trainingData/firestoreSyncStore), through the Admin SDK. */
function adminStore(db: Firestore, uid: string): SyncStore {
  const items = db.collection('workouts').doc(uid).collection('items');
  const state = db.collection('users').doc(uid).collection('settings').doc('hevySync');
  const inBatches = async <T,>(list: T[], write: (batch: WriteBatch, item: T) => void) => {
    for (let i = 0; i < list.length; i += BATCH) {
      const batch = db.batch();
      list.slice(i, i + BATCH).forEach((item) => write(batch, item));
      await batch.commit();
    }
  };
  return {
    getState: async () => ({ ...EMPTY_SYNC_STATE, ...((await state.get()).data() as Partial<SyncState> | undefined) }),
    setState: async (next) => void (await state.set(next)),
    ids: async () => (await items.listDocuments()).map((d) => d.id),
    upsert: (workouts: HevyWorkout[]) => inBatches(workouts, (batch, w) => batch.set(items.doc(w.id), w)),
    remove: (ids) => inBatches(ids, (batch, id) => batch.delete(items.doc(id))),
  };
}

/**
 * Daily sync with Hevy (vercel.json), for the days the app is not opened.
 * Dormant until CRON_SECRET is set; Vercel sends it as a bearer token.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  // An unset secret must never match: "Bearer undefined" would let anyone in.
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return void res.status(401).json({ error: 'unauthorized' });

  const key = process.env.HEVY_API_KEY;
  const owner = process.env.OWNER_EMAIL;
  const app = adminApp();
  if (!key || !owner || !app) return void res.status(200).json({ ok: false, skipped: 'HEVY_API_KEY, OWNER_EMAIL or FIREBASE_SERVICE_ACCOUNT is not set' });

  try {
    const { uid } = await getAuth(app).getUserByEmail(owner);
    const result = await syncHevy(hevyApiWithKey(key), adminStore(getFirestore(app), uid), new Date().toISOString());
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    res.status(500).json({ ok: false, error: error instanceof Error ? error.message : String(error) });
  }
}
