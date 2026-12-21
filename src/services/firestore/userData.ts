import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, type Firestore } from 'firebase/firestore';
import { goalChanges } from '@/services/calc/goals';
import { useGoalsStore } from '@/store/goalsStore';
import { useUiStore } from '@/store/uiStore';
import type { Goal } from '@/types/goal';

const report = (error: unknown) => console.error('Overload: could not save to Firestore', error);

/**
 * Loads the user's goals (goals/{uid}/items) and confirmed variants
 * (users/{uid}/settings/exerciseGroups) into the stores, then writes every
 * change back. Returns the disconnect, which also clears both stores.
 */
export function connectUserData(db: Firestore, uid: string): () => void {
  const goals = collection(db, 'goals', uid, 'items');
  const groups = doc(db, 'users', uid, 'settings', 'exerciseGroups');
  let connected = true;
  const offs: (() => void)[] = [];

  void Promise.all([getDocs(goals), getDoc(groups)])
    .then(([goalDocs, groupDoc]) => {
      if (!connected) return;
      useGoalsStore.setState({ goals: goalDocs.docs.map((d) => d.data() as Goal).sort((a, b) => a.start.localeCompare(b.start)) });
      useUiStore.setState({ groups: (groupDoc.data()?.groups ?? {}) as Record<string, string> });
      // Subscribed only after loading, so the loaded values are never written back.
      offs.push(
        useGoalsStore.subscribe((next, prev) => {
          const { saved, removed } = goalChanges(prev.goals, next.goals);
          saved.forEach((g) => setDoc(doc(goals, g.id), g).catch(report));
          removed.forEach((id) => deleteDoc(doc(goals, id)).catch(report));
        }),
        useUiStore.subscribe((next, prev) => {
          if (next.groups !== prev.groups) setDoc(groups, { groups: next.groups }).catch(report);
        }),
      );
    })
    .catch(report);

  return () => {
    connected = false;
    offs.forEach((off) => off());
    useGoalsStore.setState({ goals: [] });
    useUiStore.setState({ groups: {} });
  };
}
