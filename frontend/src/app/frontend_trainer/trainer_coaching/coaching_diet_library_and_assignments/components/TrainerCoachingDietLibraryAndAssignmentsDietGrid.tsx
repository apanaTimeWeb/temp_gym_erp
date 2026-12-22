"use client";
// RESPONSIBILITY: Renders server-filtered and server-paginated Diet Plan cards with read/view triggers.
import { Apple, Eye, Flame } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import { TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructureConstants';
import TrainerInfrastructurePagination from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructurePagination';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructureSkeletonBlock';
import TrainerInfrastructureTooltip from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructureTooltip';
import TrainerLibraryEmptyState from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsEmptyState';
import { TrainerLibraryFormatNumber } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsFormatNumber';
import type { TrainerLibraryDietGridProps } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsDietGridProps';

/** Renders Diet Library plan cards with semantic tokens, accessible loading/error/empty states, and pagination. */
export default function TrainerLibraryDietGrid({
  dietPlans,
  totalDietPlans,
  currentPage,
  isPending,
  isError,
  search,
  onPageChange,
  onViewDiet,
  onRetry,
}: TrainerLibraryDietGridProps) {
  const t = useTranslations('TRAINER_LIBRARY');
  const locale = useLocale();
  const totalPages = Math.max(1, Math.ceil(totalDietPlans / TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE));

  if (isError) {
    return (
      <div className="rounded-xl border border-border bg-danger-bg p-5 text-danger-text space-y-3" data-testid="trainer_library-trainer_library-diet-grid-danger-state-33-1" role="alert">
        <p className="text-sm font-medium">{t('TEXT_UNABLE_TO_LOAD_DIET_PLANS_PLEASE_RETRY')}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('TEXT_RETRY')}
          </button>
        )}
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {['diet-1', 'diet-2', 'diet-3', 'diet-4', 'diet-5', 'diet-6'].map((id) => (
          <div key={id} className="rounded-xl border border-border bg-card p-5 h-48">
            <TrainerInfrastructureSkeletonBlock className="w-10 h-10 rounded-xl mb-4" />
            <TrainerInfrastructureSkeletonBlock className="w-3/4 h-5 rounded mb-2" />
            <TrainerInfrastructureSkeletonBlock className="w-1/2 h-4 rounded mb-4" />
            <TrainerInfrastructureSkeletonBlock className="w-full h-10 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (dietPlans.length === 0) return <TrainerLibraryEmptyState search={search} />;

  return (
    <div className="flex flex-col h-full">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {dietPlans.map((plan) => (
          <button
            type="button"
            key={plan.id}
            onClick={() => onViewDiet(plan)}
            title={plan.name}
            className="min-h-11 text-start rounded-2xl border border-border bg-card p-5 hover:border-primary hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring flex flex-col motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out cursor-pointer"
            data-testid={`trainer_library-diet-grid-plan-${plan.id}`}
          >
            <div className="flex justify-between items-start w-full mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center border border-border bg-success-bg text-success-text shrink-0" data-testid={`trainer_library-diet-grid_plan_state${plan.id}`}>
                <Apple size={18} strokeWidth={2} aria-hidden="true" />
              </div>
              <div className="flex items-center gap-1.5">
                {plan.deletionRequested && (
                  <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-warning-bg text-warning-text border border-border">
                    {t('TEXT_PENDING_DELETION')}
                  </span>
                )}
                <span className="p-1.5 rounded-lg border border-border bg-info-bg text-info-text" title={t('TEXT_VIEW_DIET_PLAN')} aria-hidden="true">
                  <Eye size={18} strokeWidth={2} />
                </span>
              </div>
            </div>
            <TrainerInfrastructureTooltip content={plan.name}>
              <h2 className="font-bold text-text-primary truncate mb-1">{plan.name}</h2>
            </TrainerInfrastructureTooltip>
            <TrainerInfrastructureTooltip content={plan.goal}>
              <p className="text-xs text-text-secondary mb-3 truncate">{plan.goal}</p>
            </TrainerInfrastructureTooltip>
            <div className="mt-auto pt-3 border-t border-border space-y-1.5 w-full">
              {plan.calories != null ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-warning-bg px-2.5 py-1 text-xs font-medium text-warning-text">
                  <Flame size={18} className="text-warning-text" strokeWidth={2} aria-hidden="true" />
                  <span>{TrainerLibraryFormatNumber(plan.calories, locale)} {t('TEXT_KCAL_DAY')}</span>
                </div>
              ) : null}
              {plan.protein != null ? (
                <p className="text-xs text-text-secondary">
                  {t('TEXT_PROTEIN')}{TrainerLibraryFormatNumber(plan.protein, locale)}
                  {t('TEXT_G_CARBS')}{plan.carbs == null ? displayValue(null) : TrainerLibraryFormatNumber(plan.carbs, locale)}
                  {t('TEXT_G_FATS')}{plan.fats == null ? displayValue(null) : TrainerLibraryFormatNumber(plan.fats, locale)}
                  {t('TEXT_G')}
                </p>
              ) : null}
            </div>
          </button>
        ))}
      </div>
      <div className="mt-6">
        <TrainerInfrastructurePagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalDietPlans}
          itemsPerPage={TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE}
          onPageChange={onPageChange}
        />
      </div>
    </div>
  );
}
