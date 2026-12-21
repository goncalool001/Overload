import { useQueryClient } from '@tanstack/react-query';
import { signOut } from 'firebase/auth';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { MEDIA_LICENSED } from '@/components/media/ExerciseMedia';
import { Card, Panel, SectionTitle } from '@/components/ui/Card';
import { ROUTES } from '@/constants/routes';
import { auth } from '@/firebase';
import { useAuthUser } from '@/hooks/useAuthUser';
import { useFormatters } from '@/hooks/useFormatters';
import { useTraining } from '@/hooks/useTraining';
import { useWide } from '@/hooks/useWide';
import { ImportCsv } from '@/screens/data/ImportCsv';
import { suggestVariants } from '@/services/calc/variants';
import { exportRows, toCsv } from '@/services/importExport/exportRows';
import { useUiStore, type Language } from '@/store/uiStore';
import { cn } from '@/utils/cn';
import { dayOf } from '@/utils/date';

const LANGUAGES: Language[] = ['pt-PT', 'en-GB'];

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

const row = 'flex items-center justify-between gap-3 border-b border-border py-2.5';

/** Where the numbers come from, and the few things only the user can decide. */
export function DataScreen() {
  const { t } = useTranslation();
  const f = useFormatters();
  const wide = useWide();
  const { training, workouts, today, isDemo, sync, isFetching } = useTraining();
  const queryClient = useQueryClient();
  const user = useAuthUser();
  const groups = useUiStore((s) => s.groups);
  const toggleGroup = useUiStore((s) => s.toggleGroup);
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);

  const suggestions = useMemo(() => {
    const sets = new Map<string, number>();
    for (const w of workouts) for (const e of w.exercises) sets.set(e.title, (sets.get(e.title) ?? 0) + e.sets.length);
    return suggestVariants(sets);
  }, [workouts]);

  const exportAs = async (format: 'csv' | 'xlsx') => {
    if (!training) return;
    const rows = exportRows(workouts, training, groups);
    if (format === 'csv') return download('overload.csv', new Blob(['\uFEFF', toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
    // SheetJS is large: only fetched when an .xlsx is asked for.
    const XLSX = await import('xlsx');
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), 'sets');
    XLSX.writeFile(book, 'overload.xlsx');
  };

  const totals = training?.totals ?? { workouts: 0, sets: 0, exercises: 0 };
  const source = (
    <Card as="section" className="flex flex-col gap-3.5 p-4">
      <div className="flex items-center justify-between">
        <span className="font-display text-[22px] font-bold">{t('data.source')}</span>
        {isDemo ? (
          <span className="flex items-center gap-1.5 font-mono text-[12px] text-muted uppercase">
            <span className="size-2 rounded-full bg-muted" />
            {t('data.demo')}
          </span>
        ) : (
          <span className={cn('flex items-center gap-1.5 font-mono text-[12px] uppercase', sync?.error ? 'text-down' : 'text-volt')}>
            <span className={cn('size-2 rounded-full', sync?.error ? 'bg-down' : 'bg-volt')} />
            {sync?.error ? t('data.offline') : t('data.connected')}
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {(['workouts', 'sets', 'exercises'] as const).map((key) => (
          <div key={key} className="flex flex-col">
            <span className="font-display text-[28px] leading-tight font-bold">{f.number(totals[key], 0)}</span>
            <span className="text-[12.5px] text-muted">{t(`data.${key}`)}</span>
          </div>
        ))}
      </div>
      {isDemo ? (
        <span className="font-mono text-[12px] text-muted">{t('data.until', { date: f.day(today) })}</span>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[12px] text-muted" role="status">
            {sync?.error ?? (sync?.at ? t('data.syncedAt', { when: `${f.day(dayOf(sync.at))} ${f.time(sync.at)}` }) : t('data.never'))}
          </span>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => void queryClient.invalidateQueries({ queryKey: ['training'] })}
            className="h-11 flex-none cursor-pointer rounded border border-chalk px-4 text-[14.5px] font-semibold disabled:cursor-default disabled:border-border disabled:text-muted"
          >
            {isFetching ? t('data.syncing') : t('data.sync')}
          </button>
        </div>
      )}
    </Card>
  );

  const exporting = (
    <section className="flex flex-col gap-2.5">
      <SectionTitle>{t('data.export')}</SectionTitle>
      <div className="grid grid-cols-2 gap-2.5">
        {(['xlsx', 'csv'] as const).map((format) => (
          <button
            key={format}
            type="button"
            disabled={!totals.workouts}
            onClick={() => void exportAs(format)}
            className="h-11 cursor-pointer rounded border border-border bg-surface font-mono text-[13px] hover:border-muted disabled:cursor-default disabled:text-subtle"
          >
            .{format}
          </button>
        ))}
      </div>
    </section>
  );

  const variants = (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <SectionTitle>{t('data.variants')}</SectionTitle>
        <span className="font-mono text-[12px] text-muted">
          {suggestions.length ? t('data.toReview', { n: suggestions.filter((s) => !groups[s.variant]).length }) : t('data.noVariants')}
        </span>
      </div>
      {suggestions.map(({ main, variant }) => {
        const on = groups[variant] === main;
        return (
          <div key={variant} className={row}>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[14.5px]">{main}</span>
              <span className="text-[12.5px] text-muted">+ {variant}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={t('data.join', { a: main, b: variant })}
              onClick={() => toggleGroup(variant, main)}
              className={cn('flex h-7 w-12 flex-none cursor-pointer rounded-full p-[3px]', on ? 'justify-end bg-volt' : 'justify-start bg-[#3A3833]')}
            >
              <span className="size-5.5 rounded-full bg-bg" />
            </button>
          </div>
        );
      })}
    </section>
  );

  const media = (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t('data.media')}</SectionTitle>
      <div className={row}>
        <span className="text-[14.5px]">{t('data.licence')}</span>
        <span className="font-mono text-[12px] text-muted">{MEDIA_LICENSED ? t('data.licensed') : t('data.pending')}</span>
      </div>
      <div className={row}>
        <span className="text-[14.5px]">{t('data.mapped')}</span>
        {/* shortcut: nothing is mapped until the catalogue (exercises-dataset, MIT) is imported; that lands with the licence. */}
        <span className="font-mono text-[12px] text-muted">0 / {totals.exercises}</span>
      </div>
    </section>
  );

  const languages = (
    <section className="flex items-center justify-between gap-3">
      <SectionTitle>{t('data.language')}</SectionTitle>
      <div className="grid grid-cols-2 overflow-hidden rounded border border-border">
        {LANGUAGES.map((code, i) => (
          <button
            key={code}
            type="button"
            aria-pressed={language === code}
            onClick={() => setLanguage(code)}
            className={cn('h-10 cursor-pointer px-3.5 font-mono text-[13px]', i > 0 && 'border-l border-border', language === code && 'bg-chalk font-medium text-bg')}
          >
            {code.slice(0, 2).toUpperCase()}
          </button>
        ))}
      </div>
    </section>
  );

  const account = user && (
    <section className="flex items-center justify-between gap-3">
      <span className="min-w-0 truncate font-mono text-[12px] text-muted">{user.email}</span>
      <button
        type="button"
        onClick={() => {
          queryClient.clear();
          void signOut(auth!);
        }}
        className="h-11 flex-none cursor-pointer rounded border border-border px-3.5 text-[14.5px] hover:border-muted"
      >
        {t('login.signOut')}
      </button>
    </section>
  );

  const importing = <ImportCsv stored={workouts} />;
  const title = <h1 className="font-display text-[44px] leading-[0.95] font-bold">{t('data.title')}</h1>;

  if (!wide) {
    return (
      <div className="-mt-2 flex flex-col gap-5">
        <header className="flex flex-col gap-1.5">
          <Link to={ROUTES.today} className="flex min-h-11 items-center gap-1.5 text-[15px] text-muted">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
            {t('data.back')}
          </Link>
          {title}
        </header>
        {source}
        {importing}
        {variants}
        {media}
        {exporting}
        {languages}
        {account}
      </div>
    );
  }
  return (
    <>
      {title}
      <div className="grid grid-cols-12 items-start gap-5 *:min-w-0">
        <div className="col-span-6 flex flex-col gap-5">
          {source}
          <Panel wide>{importing}</Panel>
          <Panel wide>{exporting}</Panel>
        </div>
        <div className="col-span-6 flex flex-col gap-5">
          <Panel wide>{variants}</Panel>
          <Panel wide>{media}</Panel>
          <Panel wide>{languages}</Panel>
          {account && <Panel wide>{account}</Panel>}
        </div>
      </div>
    </>
  );
}
