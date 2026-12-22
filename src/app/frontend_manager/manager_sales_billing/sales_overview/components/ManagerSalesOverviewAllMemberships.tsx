// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
'use client';

import { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';
import CopyButton from '@/components/ui/CopyButton';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_sales_billing/sales_overview/constants/ManagerSalesOverviewLocalEnvConfig';
import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_sales_billing/sales_overview/constants/ManagerSalesOverviewLocalPaginationDefaults';

import ManagerSalesOverviewEmptyState from '@/app/frontend_manager/manager_sales_billing/sales_overview/components/ManagerSalesOverviewEmptyState';
import { MANAGER_MEMBERS_DIRECTORYHIP_FILTERS, MANAGER_SALES_OVERVIEW_MEMBERSHIP_FILTER_VALUES } from '@/app/frontend_manager/manager_sales_billing/sales_overview/constants/manager_sales_overview_filter.constants';
import { SALES_ACTIVE_STATUS } from '@/app/frontend_manager/manager_sales_billing/sales_overview/constants/manager_sales_overview_shared.constants';
import { MANAGER_SALES_OVERVIEW_MEMBERSHIP_TABLE_HEADERS } from '@/app/frontend_manager/manager_sales_billing/sales_overview/constants/manager_sales_overview_table.constants';
import { useManagerSalesOverviewLogic } from '@/app/frontend_manager/manager_sales_billing/sales_overview/hooks/useManagerSalesOverviewLogic';
import { ManagerSalesOverviewDisplayValue, ManagerSalesOverviewFormatCurrency, ManagerSalesOverviewFormatDate, ManagerSalesOverviewFormatRelativeDays } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewFormatters';
import type { ManagerSalesOverviewMembershipFilter } from '@/app/frontend_manager/manager_sales_billing/sales_overview/types/manager_sales_overview.types';
import type { SalesMemberSnapshot } from '@/app/frontend_manager/manager_sales_billing/sales_overview/types/manager_sales_overview_member_snapshot.types';

const TABLE_COLUMN_COUNT = 7;
const MEMBERSHIP_SKELETON_KEYS = ['m-skel-a', 'm-skel-b', 'm-skel-c', 'm-skel-d', 'm-skel-e', 'm-skel-f'] as const;

const FILTER_LABEL_KEY: Record<ManagerSalesOverviewMembershipFilter, string> = {
  All: 'FILTER_ALL',
  Active: 'FILTER_ACTIVE',
  'Expiring Soon': 'FILTER_EXPIRING_SOON',
  Expired: 'FILTER_EXPIRED',
};

const HEADER_LABEL_KEY: Record<typeof MANAGER_SALES_OVERVIEW_MEMBERSHIP_TABLE_HEADERS[number], string> = {
  Member: 'COPY_MEMBER_LABEL',
  Plan: 'COPY_PLAN',
  Start: 'COL_START',
  'End Date': 'COL_END_DATE',
  Status: 'COL_STATUS',
  Amount: 'COL_AMOUNT',
  'Days Left': 'COL_DAYS_LEFT',
};



/** Returns the Tailwind text color class for the days-left column based on urgency. */
/**
 * @description Provides the `getDaysLeftColorClass` transformation used by the owning Manager feature. Keeps display/domain shaping local so components remain focused on rendering and interaction orchestration.
 * @dependencies Uses only the values and module constants visible in this file; it does not call APIs or cross feature boundaries.
 * @edge-case Handles missing, empty, nullable, and boundary inputs according to the caller's documented UI contract without inventing business data.
 */
function getDaysLeftColorClass(daysLeft: number): string {
  if (daysLeft === 0) return 'text-danger-text';
  if (daysLeft <= 7) return 'text-danger-text';
  if (daysLeft <= 30) return 'text-warning-text';
  return 'text-success-text';
}

/** @description Renders the ManagerSalesOverviewAllMemberships component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (10 documented module/import dependencies).. @edge-case Preserves empty state, error state. */
export default function ManagerSalesOverviewAllMemberships() {
  const t = useTranslations('MANAGER_SALES_OVERVIEW');
  const locale = useLocale();

  const { currentPage, setCurrentPage, allMemberships, allMembershipsTotal, isPending, isError, errorMessage, membershipFilter: filter, setMembershipFilter: setFilter, hasActiveFilters, clearFilters } = useManagerSalesOverviewLogic();
  const [now] = useState(() => Date.now());
  const localizedHeaders = MANAGER_SALES_OVERVIEW_MEMBERSHIP_TABLE_HEADERS.map((h) => t(HEADER_LABEL_KEY[h]));

  const totalPages = Math.ceil(allMembershipsTotal / MANAGER_ITEMS_PER_PAGE) || 1;

  const filteredMemberships = allMemberships.filter((m: SalesMemberSnapshot) => {
    if (filter === MANAGER_SALES_OVERVIEW_MEMBERSHIP_FILTER_VALUES.ALL) return true;
    if (filter === MANAGER_SALES_OVERVIEW_MEMBERSHIP_FILTER_VALUES.ACTIVE) return m.status === SALES_ACTIVE_STATUS && Date.parse(String(m.expiryDate ?? '')) >= now;
    if (filter === MANAGER_SALES_OVERVIEW_MEMBERSHIP_FILTER_VALUES.EXPIRED) return Date.parse(String(m.expiryDate ?? '')) < now;
    if (filter === MANAGER_SALES_OVERVIEW_MEMBERSHIP_FILTER_VALUES.EXPIRING_SOON) {
      const daysLeft = Math.floor((Date.parse(String(m.expiryDate ?? '')) - now) / 86400000);
      return daysLeft >= 0 && daysLeft <= 7;
    }
    return true;
  });

  if (isPending) {
    return (
      <div role="status" aria-busy="true" aria-label={t('TAB_ALL_MEMBERSHIPS')} className="space-y-2">
        {MEMBERSHIP_SKELETON_KEYS.map((key) => (
          <div key={key} className="motion-safe:animate-pulse h-12 bg-card rounded border border-border" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="text-center py-16 bg-card rounded-2xl border border-danger">
        <p className="text-danger-text font-medium">{errorMessage || t("TEXT_GENERIC_ERROR")}</p>
        <span className="text-sm text-text-secondary">{t("COPY_RETRY_REQUEST_1")}</span>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        {MANAGER_MEMBERS_DIRECTORYHIP_FILTERS.map((f, mapIndex) => (
          <button
            className={`min-h-11 px-3 py-2 text-xs rounded-full font-medium border motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer ${
              f === filter
                ? 'bg-primary-subtle text-primary-text border-transparent'
                : 'border-border text-text-secondary hover:text-primary-text'
            }`}
            data-testid={`manager_sales-sales-managersalesallmemberships-button-primary-${mapIndex}`}
            key={f}
            onClick={() => setFilter(f)}
            type="button"
          >
            {t(FILTER_LABEL_KEY[f])}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div role="region" tabIndex={0} aria-label={t('TAB_ALL_MEMBERSHIPS')} className="max-h-96 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
          <ManagerInfrastructureResponsiveTable labels={localizedHeaders}>
            <table className="w-full text-start border-collapse">
              <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
                <tr>
                  {localizedHeaders.map((h, idx) => (
                    <th
                      key={h}
                      className={`text-start text-xs font-semibold text-text-secondary uppercase tracking-wider px-4 py-3 whitespace-nowrap ${
                        idx === 0 ? 'sticky start-0 z-10 bg-surface-highlight border-e border-border' : ''
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredMemberships.map((r: SalesMemberSnapshot) => {
                  const expiryTimestamp = Date.parse(String(r.expiryDate ?? ''));
                  const daysLeft = Math.floor((expiryTimestamp - now) / 86400000);
                  const daysLeftLabel = !Number.isFinite(expiryTimestamp) ? '—' : expiryTimestamp < now ? t('COPY_EXPIRED') : ManagerSalesOverviewFormatRelativeDays(daysLeft, locale);
                  return (
                    <tr key={r.id} className="hover:bg-surface-hover motion-safe:transition-colors group">
                      <td className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover border-e border-border px-4 py-3 text-sm font-medium text-text-primary whitespace-nowrap motion-safe:transition-colors">
                        <div className="flex items-center gap-2">
                          <span>{ManagerSalesOverviewDisplayValue(r.name)}</span>
                          {r.name && <CopyButton value={r.name} />}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">{typeof r.plan === 'object' && r.plan ? r.plan.name : (r.planId ? t('COPY_PLAN_NUMBER', { id: r.planId }) : t('COPY_STANDARD'))}</td>
                      <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">{r.joinDate ? ManagerSalesOverviewFormatDate(r.joinDate, locale) : '—'}</td>
                      <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">{r.expiryDate ? ManagerSalesOverviewFormatDate(r.expiryDate, locale) : '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                          r.status === SALES_ACTIVE_STATUS
                            ? 'bg-success text-on-success'
                            : 'bg-danger text-on-danger'
                        }`} data-testid="manager_sales-managersalesallmemberships-status-badge-1">
                          {r.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-text-primary whitespace-nowrap">{ManagerSalesOverviewFormatCurrency(r.paidAmount || 0, ManagerEnvConfig.currencyCode, locale)}</td>
                      <td className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${getDaysLeftColorClass(Math.max(0, daysLeft))}`}>
                        {daysLeftLabel}
                      </td>
                    </tr>
                  );
                })}
                {filteredMemberships.length === 0 && (
                  <tr>
                    <td colSpan={TABLE_COLUMN_COUNT} className="p-8 text-center">
                      <ManagerSalesOverviewEmptyState message={t("COPY_NO_MEMBERSHIPS_FOUND")} subtext={t("COPY_TRY_ADJUSTING_FILTERS")} actionLabel={hasActiveFilters ? t('COPY_CLEAR_FILTERS') : undefined} onAction={clearFilters} />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </ManagerInfrastructureResponsiveTable>
        </div>

        <div className="border-t border-border px-4 py-3 bg-card">
          <ManagerPagination data-testid="manager_sales-managersalesallmemberships-managerpagination-1"
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>
    </div>
  );
}
