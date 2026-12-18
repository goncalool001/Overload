import { hevyProvider } from '@/services/trainingData/hevyProvider';
import { mockProvider } from '@/services/trainingData/mockProvider';
import type { TrainingDataService } from '@/services/trainingData/TrainingDataService';

/** True when the app reads Hevy through the /api proxy instead of the demo CSV. */
export const USE_HEVY = import.meta.env.VITE_USE_HEVY_PROXY === 'true';

/** The active provider: Hevy when explicitly enabled, otherwise the demo (so the app works with zero keys). */
export const trainingDataService: TrainingDataService = USE_HEVY ? hevyProvider : mockProvider;
