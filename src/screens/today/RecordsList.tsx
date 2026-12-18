import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SectionTitle } from '@/components/ui/Card';
import { exercisePath } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import type { RecordEvent } from '@/services/derive/deriveTraining';

/** The latest records: what, how much, when, and the gain. */
export function RecordsList({ records }: { records: RecordEvent[] }) {
  const { t } = useTranslation();
  const f = useFormatters();
  return (
    <section className="flex flex-col gap-1">
      <SectionTitle className="mb-1.5">{t('today.records')}</SectionTitle>
      {records.map((r) => (
        <Link
          key={`${r.exercise}|${r.date}`}
          to={exercisePath(r.exercise)}
          className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 border-b border-border py-2.5"
        >
          <span className="text-[15px] font-medium">{r.exercise}</span>
          <span className="text-right font-mono text-[15px] text-volt">{f.kg(r.e1rm)}</span>
          <span className="font-mono text-[11.5px] text-muted">{f.day(r.date)}</span>
          <span className="text-right font-mono text-[11.5px] text-volt">{f.signed(r.gain)} kg</span>
        </Link>
      ))}
    </section>
  );
}
