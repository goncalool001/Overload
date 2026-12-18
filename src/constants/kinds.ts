import type { WorkoutKind } from '@/services/calc/workoutKind';

/** One colour per routine, everywhere: strip, calendar, cards. */
export const KIND_COLOR: Record<WorkoutKind, string> = {
  push: '#7FA7C9',
  pull: '#A08BC2',
  lower: '#D4A15A',
  compl: '#E08A9A',
  full: '#8A857B',
};

export const KINDS = Object.keys(KIND_COLOR) as WorkoutKind[];
