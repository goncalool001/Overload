import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { ExerciseThumb } from '@/components/media/ExerciseMedia';
import { exercisePath } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import type { DerivedExercise } from '@/services/derive/deriveTraining';
import { cn } from '@/utils/cn';
import { daysBetween } from '@/utils/date';

const FILTERS = ['all', 'rising', 'stalled', 'push', 'pull', 'lower'] as const;
type Filter = (typeof FILTERS)[number];
const SORTS = ['progress', 'frequency', 'recent'] as const;

const matches = (e: DerivedExercise, filter: Filter): boolean =>
  filter === 'all' ||
  (filter === 'rising' ? e.standing.status === 'active' && Boolean(e.run) : filter === 'stalled' ? e.standing.status !== 'active' : e.kind === filter);

/** 72 × 24 polyline of the run's estimated 1RM, lowest at the bottom. */
function sparkline(e: DerivedExercise): string {
  const sessions = e.run!.sessions;
  const values = sessions.map((s) => s.top!.e1rm);
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const span = daysBetween(sessions[0]!.date, sessions.at(-1)!.date) || 1;
  return sessions
    .map((s, i) => `${((daysBetween(sessions[0]!.date, s.date) * 72) / span).toFixed(1)},${(22 - ((values[i]! - min) * 20) / range).toFixed(1)}`)
    .join(' ');
}

interface Props {
  exercises: DerivedExercise[];
  /** Name of the exercise open beside the list (web layout). */
  selected?: string;
  /** Exercise title → still image. */
  images: Record<string, string>;
}

export function ExerciseList({ exercises, selected, images }: Props) {
  const { t } = useTranslation();
  const f = useFormatters();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<(typeof SORTS)[number]>('progress');
  const list = useRef<HTMLDivElement>(null);
  // Keep the open exercise in sight inside the list, e.g. after following a link to it.
  useEffect(() => {
    list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  const filter = (FILTERS as readonly string[]).includes(params.get('f') ?? '') ? (params.get('f') as Filter) : 'all';

  const rows = useMemo(() => {
    const progress = (e: DerivedExercise) => (e.run && !e.addedLoadOnly ? e.run.best / e.run.from : 0);
    const rank = { active: 0, stalled: 1, idle: 2 };
    return exercises
      .filter((e) => matches(e, filter) && e.name.toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a, b) =>
        sort === 'recent'
          ? b.timeline.at(-1)!.date.localeCompare(a.timeline.at(-1)!.date)
          : sort === 'frequency'
            ? b.timeline.length - a.timeline.length
            : rank[a.standing.status] - rank[b.standing.status] || progress(b) - progress(a),
      );
  }, [exercises, filter, query, sort]);

  return (
    <>
      <label className="flex h-11 items-center gap-2.5 rounded border border-border bg-surface px-3 focus-within:border-muted">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A39E93" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <span className="sr-only">{t('exercises.search')}</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('exercises.search')}
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setParams(key === 'all' ? {} : { f: key }, { replace: true })}
            className={cn(
              'h-9 cursor-pointer rounded border px-3.5 text-[14px]',
              filter === key ? 'border-chalk bg-chalk font-semibold text-bg' : 'border-border hover:border-muted',
            )}
          >
            {key === 'push' || key === 'pull' || key === 'lower' ? t(`kind.${key}`) : t(`exercises.${key}`)}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setSort(SORTS[(SORTS.indexOf(sort) + 1) % SORTS.length]!)}
        className="cursor-pointer self-start text-[13px] text-muted hover:text-chalk"
      >
        ↓ {t(`exercises.sort.${sort}`)}
      </button>

      {/* In the web layout this is the part that scrolls; px-2 leaves room for the selected row's highlight. */}
      <div ref={list} className="-mx-2 flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-2">
        {rows.length === 0 && <p className="py-3 text-[14px] text-muted">{t('exercises.none')}</p>}
        {rows.map((e) => {
          const stale = e.standing.status !== 'active';
          const muscle = e.muscles ? t(`muscle.${e.muscles.primary}`) : '';
          return (
            <Link
              key={e.name}
              to={exercisePath(e.name) + (filter === 'all' ? '' : `?f=${filter}`)}
              aria-current={selected === e.name ? 'true' : undefined}
              className={cn(
                'grid grid-cols-[48px_minmax(0,1fr)_64px_52px] items-center gap-3 border-b border-border py-3',
                selected === e.name && '-mx-2 rounded bg-bg px-2',
              )}
            >
              <ExerciseThumb src={images[e.name]} />
              <div className="flex min-w-0 flex-col gap-[3px]">
                <span className="text-[15px] leading-[1.2] font-medium">{e.name}</span>
                <span className="text-[12.5px] text-muted">{muscle}</span>
                {stale && e.standing.daysSinceBest !== null ? (
                  <span className="self-start rounded-[3px] border border-[#5F5B53] px-1.5 py-px font-mono text-[11px]">
                    {t('exercises.days', { n: e.standing.daysSinceBest })}
                  </span>
                ) : (
                  <span className="font-mono text-[11px] text-muted">{f.day(bestDay(e))}</span>
                )}
              </div>
              {e.run ? (
                <>
                  <svg
                    width="64"
                    height="24"
                    viewBox="0 0 72 24"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    data-tip={t('tip.e1rm')}
                    data-tip-value={`${f.number(e.run.from)} → ${f.kg(e.run.best)}`}
                    data-tip-note={`${t('chart.since', { month: f.month(e.run.since) })} · ${t('exercises.records', { count: e.run.records })}`}
                  >
                    <polyline points={sparkline(e)} fill="none" stroke={stale ? '#6F6A61' : '#C8F031'} strokeWidth="1.6" />
                  </svg>
                  <span className={cn('text-right font-mono text-[14px]', stale ? 'text-muted' : 'text-volt')}>
                    {e.addedLoadOnly ? `${f.signed(e.run.best - e.run.from)} kg` : f.percent(e.run.best / e.run.from - 1)}
                  </span>
                </>
              ) : (
                <span className="col-span-2 text-right font-mono text-[14px] text-quiet">–</span>
              )}
            </Link>
          );
        })}
      </div>
    </>
  );
}

/** Day the best estimated 1RM was set (last record, else first loaded session); last session for exercises without one. */
function bestDay(e: DerivedExercise): string {
  const loaded = e.timeline.filter((s) => s.top);
  return (loaded.findLast((s) => s.isRecord) ?? loaded[0] ?? e.timeline.at(-1)!).date;
}
