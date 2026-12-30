// RESPONSIBILITY: Renders ManagerLibraryDietPlansContent's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import ManagerToast from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/components/ManagerLibraryDietPlansLocalToast';

import { ManagerLibraryDietPlansSectionBoundary } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/components/ManagerLibraryDietPlansSectionBoundary';
import ManagerLibraryDietPlansDietModal from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/components/ManagerLibraryDietPlansDietModal';
import ManagerLibraryDietPlansTabs from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/components/ManagerLibraryDietPlansTabs';
import ManagerLibraryDietPlansDietView from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/components/ManagerLibraryDietPlansDietView';
import ManagerLibraryDietPlansDeletionRequestsView from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/components/ManagerLibraryDietPlansDeletionRequestsView';
import { MANAGER_LIBRARY_DIET_PLANS_ROUTES } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/config/manager_library_diet_plans.url_config';
import { useManagerLibraryDietPlansLogic } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/hooks/useManagerLibraryDietPlansLogic';


/** @description Renders the ManagerLibraryDietPlansContent component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (7 documented module/import dependencies).. @edge-case Preserves modal lifecycle and links to canonical Exercise Library. */
export function ManagerLibraryDietPlansContent() {
  const t = useTranslations('MANAGER_LIBRARY_DIET_PLANS');
  const { view, toast, hideToast } = useManagerLibraryDietPlansLogic();

  return (
    <div className="min-h-full pb-10 bg-page text-text-primary">
      <div className="p-4 sm:p-6 space-y-5">
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_LIBRARY_COLLECTIONS')}</h1>
          <Link
            href={MANAGER_LIBRARY_DIET_PLANS_ROUTES.PAGES.EXERCISE_LIBRARY}
            data-testid="manager_library-open-exercise-library"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('LINK_OPEN_EXERCISE_LIBRARY')}
            <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
        <ManagerLibraryDietPlansTabs data-testid="manager_library-managerlibrarycontent-library-tabs-1" />

        <div
          id="manager-library-tabpanel"
          role="tabpanel"
          className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card"
        >
          <ManagerLibraryDietPlansSectionBoundary
            resetKey={view}
            title={t('LDP_BOUNDARY_TITLE')}
            description={t('LDP_BOUNDARY_DESCRIPTION')}
            retryLabel={t('LDP_BOUNDARY_RETRY')}
            dataTestIdPrefix="manager_library-view-boundary"
          >
            {view === 'diet' ? (
              <ManagerLibraryDietPlansDietView />
            ) : (
              <ManagerLibraryDietPlansDeletionRequestsView />
            )}
          </ManagerLibraryDietPlansSectionBoundary>
        </div>
      </div>

      <ManagerLibraryDietPlansDietModal />

      {toast && (
        <ManagerToast data-testid="manager_library-managerlibrarycontent-managertoast-2" message={toast.message} type={toast.type} onClose={hideToast} dismissLabel={t('TEXT_DISMISS_NOTIFICATION')} />
      )}
    </div>
  );
}
