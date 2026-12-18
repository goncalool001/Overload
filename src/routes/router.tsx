import { createBrowserRouter } from 'react-router';
import { AppLayout } from '@/components/shell/AppLayout';
import { ROUTES } from '@/constants/routes';
import { ComingSoon } from '@/screens/ComingSoon';
import { ExercisesScreen } from '@/screens/ExercisesScreen';
import { GoalsScreen } from '@/screens/GoalsScreen';
import { MusclesScreen } from '@/screens/MusclesScreen';
import { TodayScreen } from '@/screens/TodayScreen';
import { WorkoutsScreen } from '@/screens/WorkoutsScreen';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: ROUTES.today, element: <TodayScreen /> },
      { path: ROUTES.exercises, element: <ExercisesScreen /> },
      { path: ROUTES.exercise, element: <ExercisesScreen /> },
      { path: ROUTES.muscles, element: <MusclesScreen /> },
      { path: ROUTES.workouts, element: <WorkoutsScreen /> },
      { path: ROUTES.goals, element: <GoalsScreen /> },
      { path: ROUTES.data, element: <ComingSoon label="nav.data" /> },
      { path: '*', element: <TodayScreen /> },
    ],
  },
]);
