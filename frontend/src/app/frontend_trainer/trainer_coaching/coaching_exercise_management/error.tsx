'use client';
import { useTranslations } from 'next-intl';

export default function TrainerCoachingExerciseManagementError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('TRAINER_WORKOUT');
  return (
    <div role="alert" className="rounded-xl border border-border bg-danger-bg p-6 text-danger-text space-y-3">
      <p className="text-sm font-medium">{t('TEXT_UNABLE_TO_LOAD_WORKOUT_DATABASE')}</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        {t('TEXT_RETRY')}
      </button>
    </div>
  );
}