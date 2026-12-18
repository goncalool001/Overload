import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { deriveTraining, type DerivedTraining } from '@/services/derive/deriveTraining';
import { trainingDataService } from '@/services/trainingData';
import type { RawWorkout } from '@/types/training';
import { useGoalsStore } from '@/store/goalsStore';
import { useUiStore } from '@/store/uiStore';
import { addDays, dayOf } from '@/utils/date';

export interface UseTraining {
  /** Null until the data has loaded. */
  training: DerivedTraining | null;
  /** The raw workouts behind it, oldest first. */
  workouts: RawWorkout[];
  /** Day the figures are as of. */
  today: string;
  isDemo: boolean;
  isLoading: boolean;
  isError: boolean;
}

const EMPTY: RawWorkout[] = [];

/** The one hook screens read from: raw workouts in, the whole derived picture out. */
export function useTraining(): UseTraining {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['training'],
    queryFn: () => trainingDataService.load(),
    staleTime: Infinity,
  });
  const today = data?.asOf ?? dayOf(new Date().toISOString());
  const scope = useUiStore((s) => s.scope);
  const goals = useGoalsStore((s) => s.goals);
  const groups = useUiStore((s) => s.groups);
  const scopeFrom = scope === '12w' ? addDays(today, 1 - 12 * 7) : scope === 'goal' ? 'goal' : undefined;
  const training = useMemo(
    () => (data ? deriveTraining({ workouts: data.workouts, muscles: data.muscles, today, goals, groups, scopeFrom }) : null),
    [data, today, goals, groups, scopeFrom],
  );
  return { training, workouts: data?.workouts ?? EMPTY, today, isDemo: Boolean(data?.asOf), isLoading, isError };
}
