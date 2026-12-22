'use client';

import { useTranslations } from 'next-intl';

import { getManagerWorkoutPlanManagementErrorMessage } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/utils/ManagerWorkoutPlanManagementErrorToast';

export default function ManagerWorkflowError({ error, reset }: { error?: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const message = getManagerWorkoutPlanManagementErrorMessage(error, t('TEXT_GENERIC_ERROR'));

  return (
    <section
      className="m-4 sm:m-6 rounded-2xl border border-danger bg-card p-6 text-center space-y-4 shadow-card"
      role="alert"
      data-testid="manager_manager_workout_diet_library-workout-plan-management-error-boundary-fallback"
    >
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-text-primary">{t('TEXT_WORKOUT_PLAN_MANAGEMENT_ERROR_TITLE')}</h2>
        <p className="text-sm text-danger-text">{message}</p>
      </div>
      <button
        type="button"
        onClick={reset}
        data-testid="manager_manager_workout_diet_library-workout-plan-management-error-boundary-button-retry"
        className="min-h-11 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {t('COPY_TRY_AGAIN')}
      </button>
    </section>
  );
}
