import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { TRAINER_COACHING_EXERCISE_MANAGEMENT_ROUTES } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/config/trainer_coaching_exercise_management.url_config';

export default async function TrainerCoachingExerciseManagementNotFound() {
  const t = await getTranslations('TRAINER_WORKOUT');
  return (
    <div className="p-6 text-text-primary">
      <p>{t('TEXT_PAGE_NOT_FOUND')}</p>
      <Link
        href={TRAINER_COACHING_EXERCISE_MANAGEMENT_ROUTES.LIST}
        className="min-h-11 inline-flex items-center underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {t('TEXT_WORKOUT_EXERCISES')}
      </Link>
    </div>
  );
}
