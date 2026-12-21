import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { Card } from '@/components/ui/Card';
import { ScreenState } from '@/components/ui/ScreenState';
import { useTraining } from '@/hooks/useTraining';
import { useWide } from '@/hooks/useWide';
import { ExerciseDetail } from '@/screens/exercises/ExerciseDetail';
import { ExerciseList } from '@/screens/exercises/ExerciseList';

/** The list and one exercise: side by side on the web, one at a time on mobile. */
export function ExercisesScreen() {
  const { t } = useTranslation();
  const wide = useWide();
  const { name } = useParams();
  const { training, images } = useTraining();
  if (!training?.totals.workouts) return <ScreenState />;

  const title = <h1 className="font-display text-[44px] leading-[0.95] font-bold">{t('exercises.title')}</h1>;
  const selected = training.exercises.find((e) => e.name === name);

  if (!wide) {
    if (name) return selected ? <ExerciseDetail key={selected.name} exercise={selected} wide={false} image={images[selected.name]} /> : <p className="text-muted">{t('exercises.notFound')}</p>;
    return (
      <div className="flex flex-col gap-4">
        {title}
        <ExerciseList exercises={training.exercises} images={images} />
      </div>
    );
  }

  // With nothing chosen the web layout opens the exercise with the most records in its run.
  const shown = selected ?? [...training.exercises].sort((a, b) => (b.run?.records ?? -1) - (a.run?.records ?? -1))[0]!;
  return (
    <div className="grid grid-cols-12 items-start gap-5">
      <div className="col-span-4 flex min-w-0 flex-col gap-5">
        {title}
        <Card className="flex flex-col gap-4 p-5">
          <ExerciseList exercises={training.exercises} selected={shown.name} images={images} />
        </Card>
      </div>
      <div className="col-span-8 flex min-w-0 flex-col gap-5">
        <ExerciseDetail key={shown.name} exercise={shown} wide image={images[shown.name]} />
      </div>
    </div>
  );
}
