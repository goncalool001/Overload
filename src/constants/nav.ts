import { IconExercises, IconGoals, IconMuscles, IconToday, IconWorkouts } from '@/components/shell/icons';
import { ROUTES } from '@/constants/routes';

/** The five destinations of the sidebar and the bottom bar; Data sits apart. */
export const NAV = [
  { to: ROUTES.today, label: 'nav.today', Icon: IconToday },
  { to: ROUTES.exercises, label: 'nav.exercises', Icon: IconExercises },
  { to: ROUTES.muscles, label: 'nav.muscles', Icon: IconMuscles },
  { to: ROUTES.workouts, label: 'nav.workouts', Icon: IconWorkouts },
  { to: ROUTES.goals, label: 'nav.goals', Icon: IconGoals },
] as const;
