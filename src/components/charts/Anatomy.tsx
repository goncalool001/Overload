import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import Model, { type IExerciseData, type Muscle } from 'react-body-highlighter';
import { useFormatters } from '@/hooks/useFormatters';
import { MUSCLE_GROUPS, type MuscleGroup, type MuscleSets } from '@/services/calc/muscles';

/** Which regions of the body model each muscle group lights up. */
const REGIONS: Record<MuscleGroup, Muscle[]> = {
  shoulders: ['front-deltoids', 'back-deltoids'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  back: ['upper-back', 'lower-back'],
  chest: ['chest'],
  quadriceps: ['quadriceps'],
  forearms: ['forearm'],
  glutes: ['gluteal'],
  hamstrings: ['hamstring'],
  calves: ['calves', 'left-soleus', 'right-soleus'],
  abs: ['abs'],
  traps: ['trapezius'],
};

const BODY = [0x2e, 0x2c, 0x28];
const VOLT = [0xc8, 0xf0, 0x31];
/** Volt at 1%…100% opacity over the body colour: the model takes colours, not opacities. */
const RAMP = Array.from({ length: 100 }, (_, i) => {
  const mix = BODY.map((c, k) => Math.round(c + ((VOLT[k]! - c) * (i + 1)) / 100));
  return `rgb(${mix.join(' ')})`;
});

interface Props {
  /** 0–1 per muscle group: the opacity of the Volt. */
  normalized: MuscleSets;
  /** Sets a week that the value 1 stands for. */
  max: number;
  /** Name the two views underneath ("frente", "costas"). */
  labels?: boolean;
}

/** Front and back of the body, each muscle lit by how much it was trained. */
export function Anatomy({ normalized, max, labels = false }: Props) {
  const { t } = useTranslation();
  const f = useFormatters();
  const data = useMemo<IExerciseData[]>(
    () =>
      MUSCLE_GROUPS.filter((g) => normalized[g] > 0).map((g) => ({
        name: g,
        muscles: REGIONS[g],
        frequency: Math.max(1, Math.round(normalized[g] * 100)),
      })),
    [normalized],
  );
  return (
    <>
      <div className="anatomy grid grid-cols-2 gap-2.5 rounded border border-border bg-surface px-3 pt-3 pb-2" role="img" aria-label={t('muscles.aria')}>
        <Model type="anterior" data={data} bodyColor="#2E2C28" highlightedColors={RAMP} />
        <Model type="posterior" data={data} bodyColor="#2E2C28" highlightedColors={RAMP} />
        {labels && (
          <>
            <span className="text-center font-mono text-[10px] text-muted">{t('muscles.front')}</span>
            <span className="text-center font-mono text-[10px] text-muted">{t('muscles.rear')}</span>
          </>
        )}
      </div>
      <div className="flex items-center gap-2 font-mono text-[11.5px] text-muted">
        <span>0</span>
        <div className="h-2 flex-1 rounded-xs bg-linear-to-r from-[#24231F] to-volt" />
        <span>{t('muscles.scale', { n: f.number(max, Number.isInteger(max) ? 0 : 1) })}</span>
      </div>
      <p className="font-mono text-[10.5px] text-subtle">{t('muscles.credit')}</p>
    </>
  );
}
