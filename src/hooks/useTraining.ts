import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { deriveTraining, type DerivedTraining } from '@/services/derive/deriveTraining';
import { trainingDataService } from '@/services/trainingData';
import { dayOf } from '@/utils/date';

export interface UseTraining {
  /** Null until the data has loaded. */
  training: DerivedTraining | null;
  /** Day the figures are as of. */
  today: string;
  isDemo: boolean;
  isLoading: boolean;
  isError: boolean;
}

/** The one hook screens read from: raw workouts in, the whole derived picture out. */
export function useTraining(): UseTraining {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['training'],
    queryFn: () => trainingDataService.load(),
    staleTime: Infinity,
  });
  const today = data?.asOf ?? dayOf(new Date().toISOString());
  const training = useMemo(
    () => (data ? deriveTraining({ workouts: data.workouts, muscles: data.muscles, today }) : null),
    [data, today],
  );
  return { training, today, isDemo: Boolean(data?.asOf), isLoading, isError };
}
