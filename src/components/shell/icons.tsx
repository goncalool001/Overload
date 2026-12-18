import type { ReactNode } from 'react';

const icon = (children: ReactNode) =>
  function Icon({ size = 22 }: { size?: number }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        {children}
      </svg>
    );
  };

export const IconToday = icon(<path d="M3 12h4l3-7 4 14 3-7h4" />);
export const IconExercises = icon(<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />);
export const IconMuscles = icon(
  <>
    <circle cx="12" cy="4.5" r="2" />
    <path d="M12 7v7M12 14l-3 7M12 14l3 7M6 9l6 1 6-1" />
  </>,
);
export const IconWorkouts = icon(
  <>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </>,
);
export const IconGoals = icon(
  <>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="4" />
  </>,
);
export const IconData = icon(
  <>
    <ellipse cx="12" cy="6" rx="7" ry="3" />
    <path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" />
  </>,
);

/** The loaded bar seen from the side. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" aria-hidden="true">
      <rect width="72" height="72" rx="4" fill="#C8F031" />
      <path d="M10 36H62" stroke="#0E0E0D" strokeWidth="5" />
      <rect x="19" y="21" width="7" height="30" fill="#0E0E0D" />
      <rect x="46" y="21" width="7" height="30" fill="#0E0E0D" />
      <rect x="12" y="27" width="6" height="18" fill="#0E0E0D" />
      <rect x="54" y="27" width="6" height="18" fill="#0E0E0D" />
    </svg>
  );
}
