import { useTranslation } from 'react-i18next';

/**
 * The exercise GIFs belong to Gym visual and need a paid licence. Until
 * VITE_MEDIA_LICENSED is "true" every exercise shows a silhouette instead.
 */
export const MEDIA_LICENSED = import.meta.env.VITE_MEDIA_LICENSED === 'true';

/** 48 px tile for lists. */
export function ExerciseThumb() {
  return (
    <div className="flex size-12 items-center justify-center rounded bg-chalk">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#8A857B" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="4.5" r="2" />
        <path d="M12 7v7M12 14l-3 6M12 14l3 6M7 9.5l5 1 5-1M4 9.5h3M17 9.5h3" />
      </svg>
    </div>
  );
}

/** The large figure at the top of an exercise. */
export function ExerciseFigure() {
  const { t } = useTranslation();
  // shortcut: silhouette only. The licensed GIF (served from our own storage, never from GitHub) lands with the catalogue mapping.
  return (
    <figure className="flex flex-col gap-1.5">
      <div className="flex h-52.5 items-center justify-center rounded bg-chalk">
        <svg
          width="150"
          height="150"
          viewBox="0 0 120 120"
          fill="none"
          stroke="#8A857B"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          role="img"
          aria-label={t('exercises.silhouette')}
        >
          <path d="M20 14h80" />
          <path d="M60 14v10" />
          <circle cx="60" cy="44" r="7" />
          <path d="M44 30l6 18 10 4 10-4 6-18" />
          <path d="M60 52v24" />
          <path d="M60 76h-14l-4 22M60 76h14l4 22" />
          <path d="M34 78h52" />
        </svg>
      </div>
      {MEDIA_LICENSED && <figcaption className="font-mono text-[11px] text-muted">© Gym visual</figcaption>}
    </figure>
  );
}
