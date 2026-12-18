import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { MANAGER_WORKOUT_PLANS_ROUTES } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/config/manager_workout_diet_library_workout_plan_management.url_config';

export default async function WorkoutPlanManagementMainNotFound() {
  const t = await getTranslations('MANAGER_WORKOUT_PLANS');

  return (
    <section className="m-4 sm:m-6 rounded-2xl border border-border bg-card p-6 text-center space-y-4 shadow-card">
      <h1 className="text-lg font-bold text-text-primary">{t('COPY_WORKOUT_MANAGEMENT')}</h1>
      <p className="text-sm text-text-secondary">{t('COPY_NO_WORKOUT_PLANS_FOUND')}</p>
      <div className="flex justify-center">
        <Link
          href={MANAGER_WORKOUT_PLANS_ROUTES.PATHS.LEAF}
          className="min-h-11 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('COPY_VIEW_WORKOUT_PLANS')}
        </Link>
      </div>
    </section>
  );
}
