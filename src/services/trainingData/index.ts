import { mockProvider } from '@/services/trainingData/mockProvider';
import type { TrainingDataService } from '@/services/trainingData/TrainingDataService';

/** The active provider. Phase 2 adds the Hevy proxy behind VITE_USE_HEVY_PROXY. */
export const trainingDataService: TrainingDataService = mockProvider;
