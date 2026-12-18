import { useSyncExternalStore } from 'react';

// The design's own breakpoint: sidebar and 12-column grid above it, bottom bar below.
const query = window.matchMedia('(min-width: 900px)');

const subscribe = (onChange: () => void) => {
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** True on the web layout, false on the mobile one. */
export const useWide = (): boolean => useSyncExternalStore(subscribe, () => query.matches);
