import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEMO_GOALS } from '@/data/demoGoals';
import type { Goal } from '@/types/goal';

interface GoalsState {
  goals: Goal[];
  /** Adds the goal, or replaces the one with the same id. */
  save: (goal: Goal) => void;
  remove: (id: string) => void;
}

// shortcut: goals live in localStorage; Phase 2 moves them to Firestore (goals/{uid}/items).
export const useGoalsStore = create<GoalsState>()(
  persist(
    (set) => ({
      goals: DEMO_GOALS,
      save: (goal) => set((s) => ({ goals: s.goals.some((g) => g.id === goal.id) ? s.goals.map((g) => (g.id === goal.id ? goal : g)) : [...s.goals, goal] })),
      remove: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
    }),
    { name: 'overload-goals' },
  ),
);
