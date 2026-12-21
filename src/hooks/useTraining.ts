import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { isFirebaseConfigured } from '@/firebase';
import { useAuthUser } from '@/hooks/useAuthUser';
import { deriveTraining, type DerivedTraining } from '@/services/derive/deriveTraining';
import { trainingDataFor, USE_HEVY } from '@/services/trainingData';
import { useGoalsStore } from '@/store/goalsStore';
import { useUiStore } from '@/store/uiStore';
import type { RawWorkout } from '@/types/training';
import { addDays, dayOf } from '@/utils/date';

export interface UseTraining {
  /** Null until the data has loaded. */
  training: DerivedTraining | null;
  /** The raw workouts behind it, oldest first. */
  workouts: RawWorkout[];
  /** Exercise title → still image; empty in demo mode. */
  images: Record<string, string>;
  /** Day the figures are as of. */
  today: string;
  isDemo: boolean;
  /** Live mode: when Hevy was last read, and the error of the latest attempt. Null in demo mode. */
  sync: { at: string | null; error: string | null } | null;
  isLoading: boolean;
  /** A sync with Hevy is under way. */
  isSyncing: boolean;
  isError: boolean;
}

const EMPTY: RawWorkout[] = [];
const NO_IMAGES: Record<string, string> = {};
/** Re-sync when the app comes back to the foreground after this long. */
const SYNC_EVERY_MS = 5 * 60_000;

/** The query keys, so a screen can ask for a sync (['sync']) or a re-read (['training']). */
export const trainingKeys = { stored: (uid: string | null) => ['training', uid], sync: (uid: string | null) => ['sync', uid] };

/** The one hook screens read from: raw workouts in, the whole derived picture out. */
export function useTraining(): UseTraining {
  const queryClient = useQueryClient();
  const uid = useAuthUser()?.uid ?? null;
  const provider = useMemo(() => trainingDataFor(uid), [uid]);
  // With Firebase, nothing loads until someone is signed in.
  const enabled = !isFirebaseConfigured || uid !== null;

  // What is stored, from the device's copy when there is one: the screens fill in at once.
  const stored = useQuery({
    queryKey: trainingKeys.stored(uid),
    queryFn: () => provider.load(true),
    enabled,
    staleTime: Infinity,
  });
  // Then Hevy, in the background; once it is done the screens re-render with a fresh read.
  const sync = useQuery({
    queryKey: trainingKeys.sync(uid),
    queryFn: async () => {
      const error = await provider.sync!();
      queryClient.setQueryData(trainingKeys.stored(uid), await provider.load(false));
      return error;
    },
    enabled: enabled && Boolean(provider.sync),
    staleTime: SYNC_EVERY_MS,
  });

  const data = stored.data;
  const today = data?.asOf ?? dayOf(new Date().toISOString());
  const scope = useUiStore((s) => s.scope);
  const goals = useGoalsStore((s) => s.goals);
  const groups = useUiStore((s) => s.groups);
  const scopeFrom = scope === '12w' ? addDays(today, 1 - 12 * 7) : scope === 'goal' ? 'goal' : undefined;
  const training = useMemo(
    () => (data ? deriveTraining({ workouts: data.workouts, muscles: data.muscles, weighIns: data.weighIns, today, goals, groups, scopeFrom }) : null),
    [data, today, goals, groups, scopeFrom],
  );
  return {
    training,
    workouts: data?.workouts ?? EMPTY,
    images: data?.images ?? NO_IMAGES,
    today,
    isDemo: !USE_HEVY,
    sync: USE_HEVY ? { at: data?.syncedAt ?? null, error: sync.data ?? null } : null,
    // An empty store on first use waits for the first sync instead of saying "no workouts".
    isLoading: stored.isLoading || (sync.isFetching && !data?.workouts.length),
    isSyncing: sync.isFetching,
    isError: stored.isError,
  };
}
