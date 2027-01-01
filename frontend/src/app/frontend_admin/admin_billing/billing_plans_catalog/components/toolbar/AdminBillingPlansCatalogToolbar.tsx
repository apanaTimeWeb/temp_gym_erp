"use client";
// RESPONSIBILITY: Renders Plans search/filter/refresh/create controls using the single Plans logic owner supplied by the module entry point.
// DATA FLOW: feature data/state and user input → AdminBillingPlansCatalogToolbar → accessible UI/events routed to owning hooks

import { useTranslations } from 'next-intl';
import { Plus, RefreshCw, Search } from 'lucide-react';
import { TIERS } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/constants/admin_billing_plans_catalog.constants';
import { useAdminPlansToolbarSearch } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/hooks/useAdminBillingPlansCatalogToolbarSearch';
import type { AdminPlansToolbarProps } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/types/AdminBillingPlansCatalogToolbarPropsTypes';

export default function AdminBillingPlansCatalogToolbar({ logic }: AdminPlansToolbarProps) {
  const t = useTranslations();
  const { totalItems, search, setSearch, tierFilter, setTierFilter, loadPlans, openAdd } = logic;
  const { localSearch, setLocalSearch } = useAdminPlansToolbarSearch(search, setSearch);

  return (
    <div className="mb-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-border border-t-2 border-t-primary bg-card p-4 sm:p-5 shadow-card">
      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
        <p className="text-sm text-secondary tabular-nums">
          {t('plans.admin_plans_toolbar.text_61b770863d')} <span className="font-bold text-text-primary">{totalItems}</span>
        </p>
        <div className="relative w-full sm:w-auto">
          <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center">
            <Search size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} />
          </span>
          <label htmlFor="admin_plans-search" className="sr-only">{t('plans.admin_plans_toolbar.text_6e18b08ca2')}</label>
          <input
            id="admin_plans-search"
            value={localSearch}
            onChange={(event) => setLocalSearch(event.target.value)}
            placeholder={t('plans.admin_plans_toolbar.text_6b5429fd0b')}
            className="w-full sm:w-64 rounded-lg border border-border-input bg-input py-2 ps-9 pe-3 text-sm text-text-primary placeholder:text-secondary focus-visible:border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ease-in-out min-h-11"
            data-testid="admin_plans-admin_plans-toolbar-search"
          />
        </div>
        <label htmlFor="admin_plans-tier" className="sr-only">{t('plans.admin_plans_toolbar.text_0e08b1c93a')}</label>
        <select
          id="admin_plans-tier"
          value={tierFilter}
          onChange={(event) => setTierFilter(event.target.value)}
          className="w-full sm:w-auto rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11"
          data-testid="admin_plans-admin_plans-toolbar-control"
        >
          <option value="All" data-testid="admin_plans-admin_plans-toolbar-control-2">{t('plans.admin_plans_toolbar.text_bb7f93d151')}</option>
          {TIERS.map((tier, tierIdx) => (
            <option key={tier} value={tier} data-testid={`admin_plans-admin_plans-toolbar-control-3-map47-${tierIdx}-1`}>{tier}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void loadPlans()}
          aria-label={t('plans.admin_plans_toolbar.text_87360b6bf2')}
          className="min-h-11 min-w-11 inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm text-secondary motion-safe:transition-all motion-safe:duration-base hover:bg-surface-hover hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ease-in-out motion-safe:active:scale-95"
          data-testid="admin_plans-admin_plans-toolbar-click"
        >
          <RefreshCw size={18} aria-hidden="true" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={openAdd}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-all motion-safe:duration-base hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ease-in-out focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 motion-safe:active:scale-95"
          data-testid="admin_plans-admin_plans-toolbar-click-2"
        >
          <Plus size={18} aria-hidden="true" strokeWidth={2} />
          {t('plans.admin_plans_toolbar.text_7e048e0455')}
        </button>
      </div>
    </div>
  );
}
