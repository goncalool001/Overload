import { db, isFirebaseConfigured } from '@/firebase';
import { firestoreSyncStore } from '@/services/trainingData/firestoreSyncStore';
import { hevyProvider } from '@/services/trainingData/hevyProvider';
import { localSyncStore } from '@/services/trainingData/localSyncStore';
import { mockProvider } from '@/services/trainingData/mockProvider';
import type { TrainingDataService } from '@/services/trainingData/TrainingDataService';

/** True when the app reads Hevy through the /api proxy instead of the demo CSV. */
export const USE_HEVY = isFirebaseConfigured || import.meta.env.VITE_USE_HEVY_PROXY === 'true';

/** Hevy into Firestore once signed in; Hevy into this browser without Firebase; otherwise the demo CSV. */
export const trainingDataFor = (uid: string | null): TrainingDataService =>
  !USE_HEVY ? mockProvider : hevyProvider(uid && db ? firestoreSyncStore(db, uid) : localSyncStore);
