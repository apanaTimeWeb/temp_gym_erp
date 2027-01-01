// RESPONSIBILITY: Renders ManagerMembershipLifecycleGrid's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerMembershipLifecycleEmptyState from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleEmptyState';
import ManagerMembershipLifecyclePlanCard from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecyclePlanCard';
import { useManagerMembershipLifecycleLogic } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleLogic';


/** @description Renders the ManagerMembershipLifecycleGrid component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (4 documented module/import dependencies).. @edge-case Preserves loading state, empty state, error state. */
export default function ManagerMembershipLifecycleGrid() {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');
  const { filteredPlans, isPending, isError, errorMessage, refetchPlans, hasActiveFilters, clearFilters, search } = useManagerMembershipLifecycleLogic();

  if (isPending) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5" role="status" aria-busy="true" aria-label={t('COPY_MEMBERSHIP_PLANS')}>
        {(['plan-skeleton-1', 'plan-skeleton-2', 'plan-skeleton-3'] as const).map((key) => (
          <div key={key} className="h-64 bg-card rounded-xl motion-safe:animate-pulse border border-border" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" data-testid="manager_plans-grid-error" className="rounded-2xl border border-danger bg-danger-bg p-8 text-center space-y-3">
        <p className="text-sm text-danger-text font-semibold">{t('COPY_FAILED_TO_LOAD_PLANS')}</p>
        {errorMessage && <p className="text-xs text-text-secondary">{errorMessage}</p>}
        {refetchPlans && (
          <button
            type="button"
            onClick={() => void refetchPlans()}
            data-testid="manager_plans-grid-retry"
            className="min-h-11 min-w-11 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('COPY_RETRY')}</span>
          </button>
        )}
      </div>
    );
  }

  if (filteredPlans.length === 0) { return <ManagerMembershipLifecycleEmptyState search={search} hasFilters={hasActiveFilters} onClearFilters={clearFilters} />; }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
      {filteredPlans.map(plan => (
        <ManagerMembershipLifecyclePlanCard key={plan.id} plan={plan} />
      ))}
    </div>
  );
}
