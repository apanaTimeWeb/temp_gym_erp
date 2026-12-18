// RESPONSIBILITY: Renders ManagerMembershipLifecycleToolbar's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { Plus, RotateCcw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { MANAGER_MEMBERSHIP_LIFECYCLE_STATUS_FILTER_OPTIONS, MANAGER_MEMBERSHIP_LIFECYCLE_TIER_FILTER_OPTIONS } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/constants/manager_membership_lifecycle.constants';
import { useManagerMembershipLifecycleLogic } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleLogic';


/** @description Renders search and filter controls for the plans list. @dependencies Local dependencies are owned by this feature module (1 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
export default function ManagerMembershipLifecycleToolbar() {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');

  const { plans, search, setSearch, tierFilter, setTierFilter, statusFilter, setStatusFilter, openCreatePlan, saving, hasActiveFilters, clearFilters } = useManagerMembershipLifecycleLogic();
  const dynamicTierOptions = Array.from(new Set([...plans.map((plan) => plan.tier), ...(tierFilter && tierFilter !== 'ALL' ? [tierFilter] : [])]))
    .filter((tier) => tier.trim().length > 0 && tier.toUpperCase() !== 'ALL' && !MANAGER_MEMBERSHIP_LIFECYCLE_TIER_FILTER_OPTIONS.some((option) => option.value.toUpperCase() === tier.toUpperCase()))
    .map((value) => ({ value, labelKey: null as string | null }));

  return (
    <div className="mb-6 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="relative flex-1 w-full sm:max-w-xs">
        <Search size={18} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" />
        <input className="w-full min-h-11 ps-9 pe-4 py-2 text-sm bg-input border border-border-input rounded-xl text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:border-primary" data-testid="manager_plans-manager-plans-main-input-text"
          type="text"
          placeholder={t("COPY_SEARCH_PLANS")}
          value={search}
          onChange={e => setSearch(e.target.value)}
          
         aria-label={t("COPY_SEARCH_PLANS")}/>
      </div>
      <select className="w-full sm:w-auto px-3 min-h-11 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:border-primary" data-testid="manager_plans-manager-plans-main-select-option-1"
        value={tierFilter}
        onChange={e => setTierFilter(e.target.value)}
        
       aria-label={t("TEXT_FILTER_PLAN_TIER")}>
        {MANAGER_MEMBERSHIP_LIFECYCLE_TIER_FILTER_OPTIONS.map((option) => <option key={option.value} value={option.value} data-testid="manager_plans-managerplanstoolbar-section-filters">{t(option.labelKey)}</option>)}
        {dynamicTierOptions.map((option) => <option key={option.value} value={option.value}>{option.value}</option>)}
      </select>
      <select className="w-full sm:w-auto px-3 min-h-11 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:border-primary" data-testid="manager_plans-manager-plans-main-select-option-2"
        value={statusFilter}
        onChange={e => setStatusFilter(e.target.value)}
        
       aria-label={t("TEXT_FILTER_PLAN_STATUS")}>
        {MANAGER_MEMBERSHIP_LIFECYCLE_STATUS_FILTER_OPTIONS.map((option) => <option key={option.value} value={option.value} data-testid="manager_plans-managerplanstoolbar-section-actions">{t(option.labelKey)}</option>)}
      </select>
      {hasActiveFilters && clearFilters && (
        <button
          type="button"
          onClick={clearFilters}
          data-testid="manager_plans-toolbar-clear-filters"
          className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border-input bg-input px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('COPY_CLEAR_FILTERS')}</span>
        </button>
      )}
      <button
        type="button"
        onClick={openCreatePlan}
        disabled={saving}
        data-testid="manager_plans-managerplanstoolbar-button-create-plan"
        className="w-full sm:w-auto sm:ms-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
      >
        <Plus size={18} strokeWidth={2} aria-hidden="true" />
        {t('CRUD_ADD_PLAN_TITLE')}
      </button>
    </div>
  );
}
