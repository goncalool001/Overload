import { createBrowserRouter } from 'react-router';
import { AppLayout } from '@/components/shell/AppLayout';
import { ROUTES } from '@/constants/routes';
import { ComingSoon } from '@/screens/ComingSoon';
import { TodayScreen } from '@/screens/TodayScreen';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: ROUTES.today, element: <TodayScreen /> },
      { path: ROUTES.exercises, element: <ComingSoon label="nav.exercises" /> },
      { path: ROUTES.exercise, element: <ComingSoon label="nav.exercises" /> },
      { path: ROUTES.muscles, element: <ComingSoon label="nav.muscles" /> },
      { path: ROUTES.workouts, element: <ComingSoon label="nav.workouts" /> },
      { path: ROUTES.goals, element: <ComingSoon label="nav.goals" /> },
      { path: ROUTES.data, element: <ComingSoon label="nav.data" /> },
      { path: '*', element: <TodayScreen /> },
    ],
  },
]);
