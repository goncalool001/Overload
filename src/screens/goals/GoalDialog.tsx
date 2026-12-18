import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGoalsStore } from '@/store/goalsStore';
import type { Goal } from '@/types/goal';
import { addDays } from '@/utils/date';

interface Props {
  /** The goal being edited, or null for a new one. */
  goal: Goal | null;
  today: string;
  /** Exercises a strength goal can be set on. */
  exercises: string[];
  onClose: () => void;
}

const field = 'h-11 w-full rounded border border-border bg-bg px-3 text-[15px] text-chalk outline-offset-2';
const label = 'flex flex-col gap-1.5 text-[13px] text-muted';

/** Create, change or remove a goal. A native dialog: focus trap, Esc and backdrop come with it. */
export function GoalDialog({ goal, today, exercises, onClose }: Props) {
  const { t } = useTranslation();
  const save = useGoalsStore((s) => s.save);
  const remove = useGoalsStore((s) => s.remove);
  const ref = useRef<HTMLDialogElement>(null);
  const [type, setType] = useState<Goal['type']>(goal?.type ?? 'strength');

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const submit = (data: FormData) => {
    const id = goal?.id ?? crypto.randomUUID();
    const start = String(data.get('start'));
    if (type === 'strength') {
      save({ id, type, exercise: String(data.get('exercise')), target: Number(data.get('target')), start, deadline: String(data.get('deadline')) });
    } else {
      save({ id, type, perWeek: Number(data.get('perWeek')), weeks: Number(data.get('weeks')), start });
    }
    onClose();
  };

  const strength = goal?.type === 'strength' ? goal : null;
  const consistency = goal?.type === 'consistency' ? goal : null;
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[min(92vw,420px)] rounded border border-border bg-surface p-5 text-chalk backdrop:bg-black/70"
    >
      <form action={submit} className="flex flex-col gap-4">
        <h2 className="font-display text-[26px] leading-none font-bold">{goal ? t('goals.edit') : t('goals.new')}</h2>
        {!goal && (
          <label className={label}>
            {t('goals.type')}
            <select value={type} onChange={(e) => setType(e.target.value as Goal['type'])} className={field}>
              <option value="strength">{t('goals.strength')}</option>
              <option value="consistency">{t('goals.consistency')}</option>
            </select>
          </label>
        )}
        {type === 'strength' ? (
          <>
            <label className={label}>
              {t('goals.exercise')}
              <select name="exercise" defaultValue={strength?.exercise} required className={field}>
                {exercises.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label className={label}>
              {t('goals.targetKg')}
              <input name="target" type="number" inputMode="decimal" min="1" step="0.5" required defaultValue={strength?.target} className={field} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className={label}>
                {t('goals.start')}
                <input name="start" type="date" required max={today} defaultValue={strength?.start ?? today} className={field} />
              </label>
              <label className={label}>
                {t('goals.deadline')}
                <input name="deadline" type="date" required min={addDays(today, 1)} defaultValue={strength?.deadline ?? addDays(today, 90)} className={field} />
              </label>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className={label}>
                {t('goals.perWeek')}
                <input name="perWeek" type="number" min="1" max="14" required defaultValue={consistency?.perWeek ?? 4} className={field} />
              </label>
              <label className={label}>
                {t('goals.weeks')}
                <input name="weeks" type="number" min="1" max="104" required defaultValue={consistency?.weeks ?? 12} className={field} />
              </label>
            </div>
            <label className={label}>
              {t('goals.start')}
              <input name="start" type="date" required max={today} defaultValue={consistency?.start ?? today} className={field} />
            </label>
          </>
        )}
        <div className="flex items-center gap-2 pt-1">
          {goal && (
            <button
              type="button"
              onClick={() => {
                remove(goal.id);
                onClose();
              }}
              className="h-11 cursor-pointer rounded px-2 text-[15px] font-semibold text-down"
            >
              {t('goals.remove')}
            </button>
          )}
          <button type="button" onClick={onClose} className="ml-auto h-11 cursor-pointer rounded border border-border px-3.5 text-[15px]">
            {t('goals.cancel')}
          </button>
          <button type="submit" className="h-11 cursor-pointer rounded bg-volt px-3.5 text-[15px] font-semibold text-bg">
            {t('goals.save')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
