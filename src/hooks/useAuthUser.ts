import { onAuthStateChanged, type User } from 'firebase/auth';
import { useSyncExternalStore } from 'react';
import { auth } from '@/firebase';

/** undefined while Firebase is still checking the session; null when signed out or not configured. */
let user: User | null | undefined = auth ? undefined : null;
const listeners = new Set<() => void>();
if (auth) {
  onAuthStateChanged(auth, (next) => {
    user = next;
    listeners.forEach((l) => l());
  });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useAuthUser = (): User | null | undefined => useSyncExternalStore(subscribe, () => user);
