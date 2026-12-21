import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEMO_GOALS } from '@/data/demoGoals';
import { isFirebaseConfigured } from '@/firebase';
import type { Goal } from '@/types/goal';

interface GoalsState {
  goals: Goal[];
  /** Adds the goal, or replaces the one with the same id. */
  save: (goal: Goal) => void;
  remove: (id: string) => void;
}

// Signed in, goals come from and go to Firestore (services/firestore/userData); localStorage only keeps them in demo mode.
export const useGoalsStore = create<GoalsState>()(
  persist(
    (set) => ({
      goals: isFirebaseConfigured ? [] : DEMO_GOALS,
      save: (goal) => set((s) => ({ goals: s.goals.some((g) => g.id === goal.id) ? s.goals.map((g) => (g.id === goal.id ? goal : g)) : [...s.goals, goal] })),
      remove: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
    }),
    { name: 'overload-goals' },
  ),
);
