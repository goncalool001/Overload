import { collection, doc, getDoc, getDocs, setDoc, writeBatch, type Firestore, type WriteBatch } from 'firebase/firestore';
import { EMPTY_SYNC_STATE, toRawWorkout, type SyncState } from '../../../api/_sync';
import type { WorkoutStore } from '@/services/trainingData/hevyProvider';
import type { HevyWorkout } from '@/types/hevy';

/** Firestore allows 500 writes a batch. */
const BATCH = 400;

/** Raw Hevy workouts in workouts/{uid}/items/{id}, sync state in users/{uid}/settings/hevySync. Nothing derived is stored. */
export function firestoreSyncStore(db: Firestore, uid: string): WorkoutStore {
  const items = collection(db, 'workouts', uid, 'items');
  const state = doc(db, 'users', uid, 'settings', 'hevySync');
  const inBatches = async <T,>(list: T[], write: (batch: WriteBatch, item: T) => void) => {
    for (let i = 0; i < list.length; i += BATCH) {
      const batch = writeBatch(db);
      list.slice(i, i + BATCH).forEach((item) => write(batch, item));
      await batch.commit();
    }
  };
  return {
    getState: async () => ({ ...EMPTY_SYNC_STATE, ...((await getDoc(state)).data() as Partial<SyncState> | undefined) }),
    setState: (next) => setDoc(state, next),
    ids: async () => (await getDocs(items)).docs.map((d) => d.id),
    upsert: (workouts) => inBatches(workouts, (batch, w) => batch.set(doc(items, w.id), w)),
    remove: (ids) => inBatches(ids, (batch, id) => batch.delete(doc(items, id))),
    all: async () => (await getDocs(items)).docs.map((d) => toRawWorkout(d.data() as HevyWorkout)),
  };
}
