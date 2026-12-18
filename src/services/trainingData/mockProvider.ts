import { DEMO_MUSCLE_MAP } from '@/data/muscleMap';
import { dedupeImport, parseHevyCsv } from '@/services/importExport/hevyCsv';
import { readImported } from '@/services/trainingData/localWorkouts';
import type { TrainingDataService } from '@/services/trainingData/TrainingDataService';
import { dayOf } from '@/utils/date';

// The export is personal and git-ignored: where it is missing the glob is empty and demo mode starts blank.
const fixtures = import.meta.glob<string>('/fixtures/workouts.csv', { query: '?raw', import: 'default' });

/** Demo mode: no keys, no network. Reads the Hevy export from fixtures/, plus whatever was imported in the Data screen. */
export const mockProvider: TrainingDataService = {
  async load() {
    const read = fixtures['/fixtures/workouts.csv'];
    const fixture = parseHevyCsv(read ? await read() : '').workouts;
    const workouts = [...fixture, ...dedupeImport(fixture, readImported()).fresh].sort((a, b) => a.start_time.localeCompare(b.start_time));
    const last = workouts.at(-1);
    return { workouts, muscles: DEMO_MUSCLE_MAP, asOf: last ? dayOf(last.start_time) : null };
  },
};
