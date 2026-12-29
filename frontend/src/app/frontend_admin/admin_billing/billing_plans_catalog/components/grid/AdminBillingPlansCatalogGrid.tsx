"use client";
// RESPONSIBILITY: Renders the grid of membership plan cards with edit/delete actions and pagination.
// DATA FLOW: feature data/state and user input → AdminBillingPlansCatalogGrid → accessible UI/events routed to owning hooks

import { useLocale, useTranslations } from 'next-intl';
import { Edit2, Trash2, Tag, CheckCircle, Loader2, Snowflake } from 'lucide-react';
import { displayValue } from '@/lib/display_value';
import { AdminPlansFormatCurrency } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/utils/AdminBillingPlansCatalogFormatCurrency';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/AdminBillingPlansCatalogPagination';
import { PLANS_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/constants/admin_billing_plans_catalog.constants';
import type { AdminPlansGridProps } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/types/AdminBillingPlansCatalogGridPropsTypes';

export default function AdminBillingPlansCatalogGrid({ logic }: AdminPlansGridProps) {
  const locale = useLocale();
  const t = useTranslations();

  const { plans, totalItems, totalPages, status, search, setSearch, tierFilter, setTierFilter, currentPage, setCurrentPage, openEdit, deletePlan, deletingPlanId, loadPlans } = logic;
  const currentData = plans;
  const hasFilters = search.trim() !== '' || tierFilter !== 'All';

  if (status === 'pending') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1" role="status" aria-live="polite" aria-busy="true">
        <span className="sr-only">{t('plans.admin_plans_grid.loadingPlans')}</span>
        {['row-1', 'row-2', 'row-3'].map((i) => (
          <div key={`plans-grid-skeleton-${i}`} aria-hidden="true" className="h-96 bg-skeleton-base rounded-2xl border border-border motion-safe:animate-pulse motion-safe:duration-base" />
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div role="alert" className="text-center py-16 px-4 bg-danger-bg rounded-2xl border border-border">
        <p className="text-danger-text font-medium">{t('plans.admin_plans_grid.text_2122500ef6')}</p>
        <p className="text-sm mt-1 text-secondary">{t('plans.admin_plans_grid.text_11ee134422')}</p>
        <button
          type="button"
          onClick={() => void loadPlans()}
          className="mt-4 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('plans.admin_plans_grid.retry')}
        </button>
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <div className="text-center py-16 px-4 bg-card rounded-2xl border border-border space-y-4" data-testid="admin_plans-empty-state">
        <p className="text-secondary">
          {hasFilters ? t('plans.admin_plans_grid.filteredEmpty') : t('plans.admin_plans_grid.text_a05fc9f95b')}
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={() => { setSearch(''); setTierFilter('All'); }}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-border bg-input px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="admin_plans-clear-filters"
          >
            {t('plans.admin_plans_grid.clearFilters')}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-96">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 flex-1">
        {currentData.map((p, i) => (
          <div
            key={p.id}
            className="bg-card border border-border hover:border-border-hover rounded-2xl p-5 shadow-card relative motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5"
          >
            <div>
              <div className="flex justify-between items-start gap-2 mb-4">
                <div className="min-w-0">
                  <h3 className="text-xl font-bold text-text-primary truncate">{displayValue(p.name)}</h3>
                  <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-input border border-border text-secondary mt-1" data-testid={`plans-catalog-plans-catalog-grid-status-badge-${p.id}`}>
                    {displayValue(p.tier)}
                  </span>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ease-in-out motion-safe:active:scale-95"
                    title={t('plans.admin_plans_grid.text_13a7a7c3a7')}
                    aria-label={t('admin_plans_grid.auto_edit', { name: p.name })}
                    data-testid={`admin_plans-admin_plans-grid-click-map61-${i}-2`}
                  >
                    <Edit2 size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={deletingPlanId === p.id}
                    aria-busy={deletingPlanId === p.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!deletingPlanId) void deletePlan(p.id);
                    }}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg text-danger-text hover:bg-danger-bg motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ease-in-out motion-safe:active:scale-95"
                    title={t('plans.admin_plans_grid.text_75cd512896')}
                    aria-label={t('admin_plans_grid.auto_delete', { name: p.name })}
                    data-testid={`admin_plans-admin_plans-grid-click-2-map61-${i}-3`}
                  >
                    {deletingPlanId === p.id ? <Loader2 size={18} className="motion-safe:animate-spin" strokeWidth={2} aria-hidden="true" /> : <Trash2 size={18} strokeWidth={2} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 bg-input p-4 rounded-xl">
                <div>
                  <p className="text-xs text-secondary">{t('plans.admin_plans_grid.text_7b01bcf516')}</p>
                  <p className="font-bold text-text-primary tabular-nums">{AdminPlansFormatCurrency(p.price1Month, p.currency, locale)}</p>
                </div>
                <div>
                  <p className="text-xs text-secondary">{t('plans.admin_plans_grid.text_8ce49e113d')}</p>
                  <p className="font-bold text-text-primary tabular-nums">{AdminPlansFormatCurrency(p.price3Month, p.currency, locale)}</p>
                </div>
                <div>
                  <p className="text-xs text-secondary">{t('plans.admin_plans_grid.text_422c023cc8')}</p>
                  <p className="font-bold text-text-primary tabular-nums">{AdminPlansFormatCurrency(p.price6Month, p.currency, locale)}</p>
                </div>
                <div>
                  <p className="text-xs text-secondary">{t('plans.admin_plans_grid.text_2de83657ff')}</p>
                  <p className="font-bold text-success-text tabular-nums">{AdminPlansFormatCurrency(p.price12Month, p.currency, locale)}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-text-primary uppercase tracking-wide mb-3 flex items-center gap-1.5">
                  <Tag size={18} strokeWidth={2} aria-hidden="true" /> {t('plans.admin_plans_grid.text_fc338f87a0')}
                </p>
                <ul className="space-y-2.5">
                  {p.features.map((feature, featIdx) => (
                    <li key={`${p.id}-${featIdx}`} className="flex items-start gap-2 text-sm text-secondary">
                      <CheckCircle size={18} className="text-success-text shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" />
                      <span>{displayValue(feature)}</span>
                    </li>
                  ))}
                  {p.freezeAllowed && (
                    <li className="flex items-start gap-2 text-sm text-secondary">
                      <Snowflake size={18} className="text-info-text shrink-0 mt-0.5" strokeWidth={2} aria-hidden="true" />
                      <span>{t('plans.admin_plans_grid.text_7346564378')}</span>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <AdminNavigationLayoutPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={PLANS_ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
