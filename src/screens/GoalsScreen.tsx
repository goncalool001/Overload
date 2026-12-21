import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Eyebrow } from '@/components/ui/Card';
import { ScreenState } from '@/components/ui/ScreenState';
import { isDemoGoal } from '@/data/demoGoals';
import { useFormatters } from '@/hooks/useFormatters';
import { useTraining } from '@/hooks/useTraining';
import { useWide } from '@/hooks/useWide';
import { GoalDialog } from '@/screens/goals/GoalDialog';
import type { GoalProgress, GoalStatus } from '@/services/calc/goals';
import type { Goal } from '@/types/goal';
import { cn } from '@/utils/cn';

const CHIP: Record<GoalStatus, string> = {
  reached: 'border-volt text-volt',
  on: 'border-volt text-volt',
  behind: 'border-down text-down',
  remaining: 'border-muted text-muted',
};

function GoalCard({ progress, onEdit }: { progress: GoalProgress; onEdit: () => void }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const { goal, status } = progress;
  const plain = (n: number) => f.number(n, Number.isInteger(n) ? 0 : 1);
  /** "fim jan 2027": a third of the month is as precise as a projection gets. */
  const roughly = (day: string) => {
    const part = Number(day.slice(8)) <= 10 ? 'early' : Number(day.slice(8)) <= 20 ? 'mid' : 'late';
    return t(`goals.${part}`, { month: `${f.monthShort(day)} ${day.slice(0, 4)}` });
  };

  const strength = goal.type === 'strength' ? (progress as Extract<GoalProgress, { goal: { type: 'strength' } }>) : null;
  const consistency = goal.type === 'consistency' ? (progress as Extract<GoalProgress, { goal: { type: 'consistency' } }>) : null;
  const chip = status === 'remaining' ? t('goals.status.remaining', { n: consistency!.remaining }) : t(`goals.status.${status}`);

  return (
    <Card as="article" className="relative flex flex-col gap-3 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`${t('goals.edit')}: ${strength ? strength.goal.exercise : t('goals.consistency')}`}
          className="cursor-pointer text-left text-[15px] font-medium after:absolute after:inset-0"
        >
          {strength ? strength.goal.exercise : t('goals.consistency')}
        </button>
        <span className={cn('rounded-[3px] border px-1.5 py-0.5 font-mono text-[11px] whitespace-nowrap uppercase', CHIP[status])}>{chip}</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-display text-[40px] leading-none font-bold">{strength ? f.number(strength.now) : consistency!.now}</span>
        <span className="font-mono text-[14px] text-muted">
          / {strength ? `${plain(strength.goal.target)} kg` : t('goals.weeksTarget', { weeks: consistency!.goal.weeks, perWeek: consistency!.goal.perWeek })}
        </span>
      </div>
      <div
        className="relative h-2 rounded-xs bg-bg"
        data-tip={t('tip.progress', { n: Math.round(progress.progress * 100) })}
        data-tip-note={status === 'reached' ? undefined : t('tip.expected', { n: Math.round(progress.expected * 100) })}
        data-tip-tone={status === 'behind' ? 'down' : 'up'}
      >
        <div className={cn('absolute inset-y-0 left-0 rounded-xs', status === 'behind' ? 'bg-subtle' : 'bg-volt')} style={{ width: `${progress.progress * 100}%` }} />
        <div className="absolute -inset-y-1 w-0.5 bg-chalk" style={{ left: `${progress.expected * 100}%` }} />
      </div>
      <div className="flex justify-between gap-3 font-mono text-[12px] text-muted">
        {strength ? (
          <>
            <span>{strength.pace === null ? t('goals.noPace') : t('goals.pace', { n: f.signed(strength.pace) })}</span>
            <span>
              {status === 'on' && strength.eta
                ? roughly(strength.eta)
                : status === 'reached'
                  ? ''
                  : t('goals.target', { month: `${f.monthShort(strength.goal.deadline)} ${strength.goal.deadline.slice(0, 4)}` })}
            </span>
          </>
        ) : (
          <>
            <span>{t('goals.thisWeek', { count: consistency!.thisWeek })}</span>
            <span>{status === 'reached' ? '' : t('goals.until', { day: f.weekday(consistency!.weekEnds) })}</span>
          </>
        )}
      </div>
    </Card>
  );
}

/** When do I get to my strength goals? A card per goal with pace and expected date. */
export function GoalsScreen() {
  const { t } = useTranslation();
  const wide = useWide();
  const { training, today } = useTraining();
  // undefined = closed, null = new goal.
  const [editing, setEditing] = useState<Goal | null | undefined>(undefined);
  const opener = useRef<HTMLButtonElement>(null);
  if (!training?.totals.workouts) return <ScreenState />;

  const goals = training.goals;
  const onPace = goals.filter((g) => g.status === 'on' || g.status === 'reached').length;
  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-end justify-between">
        <div className="flex flex-col gap-1.5">
          <Eyebrow>{goals.length ? t('goals.onPace', { n: onPace, total: goals.length }) : t('goals.none')}</Eyebrow>
          <h1 className="font-display text-[44px] leading-[0.95] font-bold">{t('goals.title')}</h1>
        </div>
        <button
          ref={opener}
          type="button"
          onClick={() => setEditing(null)}
          className="h-11 cursor-pointer rounded bg-volt px-3.5 text-[15px] font-semibold text-bg hover:bg-[#DAFF5C]"
        >
          {t('goals.add')}
        </button>
      </header>
      <div className={cn('grid gap-5', wide ? 'grid-cols-2' : 'grid-cols-1')}>
        {goals.map((g) => (
          <GoalCard key={g.goal.id} progress={g} onEdit={() => setEditing(g.goal)} />
        ))}
      </div>
      {goals.length > 0 && (
        <p className="font-mono text-[11.5px] text-quiet">
          {t('goals.legend')}
          {goals.every((g) => isDemoGoal(g.goal)) && ` · ${t('goals.examples')}`}
        </p>
      )}
      {editing !== undefined && (
        <GoalDialog
          goal={editing}
          today={today}
          exercises={training.exercises.filter((e) => e.run).map((e) => e.name).sort()}
          onClose={() => {
            setEditing(undefined);
            opener.current?.focus();
          }}
        />
      )}
    </div>
  );
}
