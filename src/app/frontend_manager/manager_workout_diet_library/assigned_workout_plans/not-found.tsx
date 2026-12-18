import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { MANAGER_WORKOUT_PLANS_ROUTES } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/config/manager_workout_diet_library_assigned_workout_plans.url_config';

export default async function AssignedWorkoutPlansMainNotFound() {
  const t = await getTranslations('MANAGER_WORKOUT_PLANS');

  return (
    <section className="m-4 sm:m-6 rounded-2xl border border-border bg-card p-6 text-center space-y-4 shadow-card">
      <h1 className="text-lg font-bold text-text-primary">{t('COPY_ASSIGNED_WORKOUT_PLANS')}</h1>
      <p className="text-sm text-text-secondary">{t('COPY_NO_ASSIGNED_PLANS')}</p>
      <div className="flex justify-center">
        <Link
          href={MANAGER_WORKOUT_PLANS_ROUTES.PATHS.LEAF}
          className="min-h-11 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          {t('COPY_VIEW_ASSIGNED_PLANS')}
        </Link>
      </div>
    </section>
  );
}
