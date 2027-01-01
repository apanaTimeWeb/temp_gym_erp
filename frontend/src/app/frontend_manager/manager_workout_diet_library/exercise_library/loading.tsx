'use client';

import { useTranslations } from 'next-intl';

export default function ExerciseLibraryMainLoading() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');

  return (
    <div className="p-4 sm:p-6 space-y-4" role="status" aria-live="polite">
      <p className="sr-only">{t('TEXT_EXERCISE_LIBRARY_LOADING')}</p>
      <div className="h-24 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      <div className="h-12 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      <div className="h-80 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
    </div>
  );
}
