export const ROUTES = {
  today: '/',
  exercises: '/exercicios',
  exercise: '/exercicios/:name',
  muscles: '/musculos',
  workouts: '/treinos',
  goals: '/metas',
  data: '/dados',
} as const;

export const exercisePath = (name: string): string => `${ROUTES.exercises}/${encodeURIComponent(name)}`;
