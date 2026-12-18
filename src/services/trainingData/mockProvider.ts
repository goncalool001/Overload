import { DEMO_MUSCLE_MAP } from '@/data/muscleMap';
import { parseHevyCsv } from '@/services/importExport/hevyCsv';
import type { TrainingDataService } from '@/services/trainingData/TrainingDataService';
import { dayOf } from '@/utils/date';

// The export is personal and git-ignored: where it is missing the glob is empty and demo mode starts blank.
const fixtures = import.meta.glob<string>('/fixtures/workouts.csv', { query: '?raw', import: 'default' });

/** Demo mode: no keys, no network. Reads the Hevy export from fixtures/. */
export const mockProvider: TrainingDataService = {
  async load() {
    const read = fixtures['/fixtures/workouts.csv'];
    const { workouts } = parseHevyCsv(read ? await read() : '');
    const last = workouts.at(-1);
    return { workouts, muscles: DEMO_MUSCLE_MAP, asOf: last ? dayOf(last.start_time) : null };
  },
};
