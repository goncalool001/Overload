import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionTitle } from '@/components/ui/Card';
import { useFormatters } from '@/hooks/useFormatters';
import { dedupeImport, parseHevyCsv, type ImportError } from '@/services/importExport/hevyCsv';
import { readImported, writeImported } from '@/services/trainingData/localWorkouts';
import type { RawWorkout } from '@/types/training';
import { dayOf } from '@/utils/date';

interface Preview {
  parsed: RawWorkout[];
  fresh: RawWorkout[];
  errors: ImportError[];
}

const SHOWN_ERRORS = 5;

/** Reads a Hevy export, shows what it holds and what is new, and only then stores it. */
export function ImportCsv({ stored }: { stored: RawWorkout[] }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const queryClient = useQueryClient();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const imported = readImported().length;

  const read = async (file: File | undefined) => {
    if (!file) return;
    const { workouts, errors } = parseHevyCsv(await file.text());
    setMessage(null);
    setPreview({ parsed: workouts, fresh: dedupeImport(stored, workouts).fresh, errors });
  };

  const store = (workouts: RawWorkout[], done: string) => {
    try {
      writeImported(workouts);
      setMessage({ text: done });
    } catch {
      setMessage({ text: t('data.full'), bad: true });
    }
    setPreview(null);
    void queryClient.invalidateQueries({ queryKey: ['training'] });
  };

  const sets = preview?.parsed.reduce((n, w) => n + w.exercises.reduce((m, e) => m + e.sets.length, 0), 0) ?? 0;
  return (
    <section className="flex flex-col gap-2.5">
      <SectionTitle>{t('data.import')}</SectionTitle>
      <label className="flex h-22 cursor-pointer flex-col items-center justify-center gap-1 rounded border border-dashed border-[#5F5B53] text-[14px] text-muted focus-within:border-chalk hover:border-muted">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ECE8DF" strokeWidth="1.8" aria-hidden="true">
          <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
        </svg>
        <span>{t('data.drop')}</span>
        <input
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={(e) => {
            void read(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>

      {preview && (
        <div className="flex flex-col gap-2 rounded border border-border bg-surface p-3.5 font-mono text-[12px]" role="status">
          {preview.parsed.length > 0 && (
            <>
              <span>
                {t('data.summary', {
                  workouts: f.number(preview.parsed.length, 0),
                  sets: f.number(sets, 0),
                  from: f.day(dayOf(preview.parsed[0]!.start_time)),
                  to: f.day(dayOf(preview.parsed.at(-1)!.start_time)),
                })}
              </span>
              <span className="text-volt">{t('data.fresh', { fresh: preview.fresh.length, duplicates: preview.parsed.length - preview.fresh.length })}</span>
            </>
          )}
          {preview.errors.slice(0, SHOWN_ERRORS).map((e) => (
            <span key={e.line} className="text-down">
              {t('data.line', { n: e.line })}: {e.message}
            </span>
          ))}
          {preview.errors.length > SHOWN_ERRORS && <span className="text-down">{t('data.more', { n: preview.errors.length - SHOWN_ERRORS })}</span>}
          <div className="flex gap-2 pt-1 font-sans">
            <button
              type="button"
              disabled={!preview.fresh.length}
              onClick={() => store([...readImported(), ...preview.fresh], t('data.imported', { count: preview.fresh.length }))}
              className="h-11 cursor-pointer rounded bg-volt px-3.5 text-[14.5px] font-semibold text-bg disabled:cursor-default disabled:bg-border disabled:text-muted"
            >
              {t('data.confirm', { count: preview.fresh.length })}
            </button>
            <button type="button" onClick={() => setPreview(null)} className="h-11 cursor-pointer rounded border border-border px-3.5 text-[14.5px]">
              {t('data.cancel')}
            </button>
          </div>
        </div>
      )}
      {message && (
        <p role="status" className={`font-mono text-[12px] ${message.bad ? 'text-down' : 'text-volt'}`}>
          {message.text}
        </p>
      )}
      {imported > 0 && !preview && (
        <button type="button" onClick={() => store([], '')} className="min-h-11 cursor-pointer self-start text-[13px] text-muted underline hover:text-chalk">
          {t('data.clear', { count: imported })}
        </button>
      )}
    </section>
  );
}
