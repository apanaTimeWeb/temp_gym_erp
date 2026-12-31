"use client";
// RESPONSIBILITY: Renders the paginated, filterable table of all gym memberships. KPI cards double as interactive filters. Receives data via useAdminSalesLogic state. No API calls.
// DATA FLOW: feature data/state and user input → AdminSalesAnalyticsAllMemberships → accessible UI/events routed to owning hooks.

import { useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { AlertTriangle, CheckCircle, Users, XCircle } from 'lucide-react';
import { displayValue } from '@/lib/display_value';
import { CopyButton } from '@/components/ui/CopyButton';
import { ADMIN_SALES_MEMBERSHIPS_ROUTES } from '@/app/frontend_admin/admin_sales/sales_memberships/config/admin_sales_memberships.url_config';
import {
  ADMIN_SALES_MEMBERSHIP_FILTER,
  ADMIN_SALES_MEMBERSHIP_STATUS,
  ADMIN_SALES_MEMBERSHIP_STATUS_LABEL_KEYS,
  SALES_ITEMS_PER_PAGE,
} from '@/app/frontend_admin/admin_sales/sales_memberships/constants/AdminSalesMembershipsConstants';
import { useAdminSalesLogic } from '@/app/frontend_admin/admin_sales/sales_memberships/hooks/useAdminSalesMembershipsLogic';
import { AdminSalesFormatCurrency } from '@/app/frontend_admin/admin_sales/sales_memberships/utils/AdminSalesMembershipsFormatCurrency';
import { formatDate, getAdminSalesMembershipsDaysLeft } from '@/app/frontend_admin/admin_sales/sales_memberships/utils/AdminSalesMembershipsFormatters';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_sales/sales_memberships/components/AdminSalesMembershipsPagination';
import AdminSalesEmptyState from '@/app/frontend_admin/admin_sales/sales_memberships/components/empty_state/AdminSalesMembershipsEmptyState';
import type { Member, MembershipFilter } from '@/app/frontend_admin/admin_sales/sales_memberships/types/AdminSalesMembershipsTypes';

function getDaysLeftColorClass(daysLeft: number): string {
  if (!Number.isFinite(daysLeft)) return 'text-secondary';
  if (daysLeft <= 7) return 'text-danger-text';
  if (daysLeft <= 30) return 'text-warning-text';
  return 'text-success-text';
}

/**
 * AdminSalesAnalyticsAllMemberships renders the admin sales all memberships UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default function AdminSalesAnalyticsAllMemberships() {
  const locale = useLocale();
  const t = useTranslations();
  const {
    currentPage,
    setCurrentPage,
    allMemberships,
    allMembershipsTotal,
    allMembershipsStatus,
    allMembershipsError,
    retryAllMemberships,
    membershipFilter,
    setMembershipFilter,
    membershipKpiCounts,
    membershipKpiCountsPending,
    membershipKpiCountsError,
    retryMembershipKpiCounts,
  } = useAdminSalesLogic();
  const activeFilter = membershipFilter;
  const tableHeaders = [
    t('sales.AdminAuditRepair.member'),
    t('sales.AdminAuditRepair.plan'),
    t('sales.AdminAuditRepair.start'),
    t('sales.AdminAuditRepair.endDate'),
    t('sales.AdminAuditRepair.status'),
    t('sales_memberships.paidAmountHeader'),
    t('sales.AdminAuditRepair.daysLeft'),
  ] as const;

  const counts = useMemo(() => ({
    All: allMembershipsTotal,
    Active: membershipKpiCounts.active,
    'Expiring Soon': membershipKpiCounts.expiringSoon,
    Expired: membershipKpiCounts.expired,
  }), [allMembershipsTotal, membershipKpiCounts]);

  const totalPages = Math.ceil(allMembershipsTotal / SALES_ITEMS_PER_PAGE) || 1;

  const kpiCards = [
    { filter: ADMIN_SALES_MEMBERSHIP_FILTER.ALL as MembershipFilter, label: t('sales_memberships.totalMembershipsLabel'), count: counts.All, icon: Users, color: 'text-primary-text', bg: 'bg-primary-subtle', activeBorder: 'border-focus' },
    { filter: ADMIN_SALES_MEMBERSHIP_FILTER.ACTIVE as MembershipFilter, label: t('sales.AdminAuditRepair.active'), count: counts.Active, icon: CheckCircle, color: 'text-success-text', bg: 'bg-success-bg', activeBorder: 'border-primary' },
    { filter: ADMIN_SALES_MEMBERSHIP_FILTER.EXPIRING_SOON as MembershipFilter, label: t('sales.AdminAuditRepair.expiringSoon'), count: counts['Expiring Soon'], icon: AlertTriangle, color: 'text-warning-text', bg: 'bg-warning-bg', activeBorder: 'border-primary' },
    { filter: ADMIN_SALES_MEMBERSHIP_FILTER.EXPIRED as MembershipFilter, label: t('sales.AdminAuditRepair.expired'), count: counts.Expired, icon: XCircle, color: 'text-danger-text', bg: 'bg-danger-bg', activeBorder: 'border-primary' },
  ];

  if (allMembershipsStatus === 'pending') {
    return (
      <div className="space-y-4" aria-busy="true">
        <p className="sr-only" role="status" aria-live="polite">{t('sales.AdminRepair.loadingCount')}</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {['row-1', 'row-2', 'row-3', 'row-4'].map((id) => (
            <div key={`sales-membership-skeleton-${id}`} className="motion-safe:animate-pulse h-20 bg-input rounded-xl border border-border motion-safe:duration-base" />
          ))}
        </div>
        <div className="space-y-2">
          {['l1', 'l2', 'l3', 'l4', 'l5', 'l6'].map((id) => (
            <div key={`sales-membership-row-skeleton-${id}`} className="motion-safe:animate-pulse h-12 bg-card rounded border border-border motion-safe:duration-base" />
          ))}
        </div>
      </div>
    );
  }

  if (allMembershipsStatus === 'error') {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-danger-bg p-4">
        <p className="text-danger-text">{allMembershipsError || t('sales.admin_sales_all_memberships.auto_loadFailed')}</p>
        <button
          type="button"
          onClick={() => void retryAllMemberships()}
          className="min-h-11 min-w-11 rounded-md border border-border bg-card px-4 text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
          data-testid="sales-analytics-sales-analytics-all-memberships-retry-all-memberships"
        >
          {t('sales.SalesError.text_042c862e44')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {membershipKpiCountsError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-danger-bg p-3 text-sm text-danger-text">
          <span>{t('sales.AdminRepair.membershipKpiError')}</span>
          <button
            type="button"
            onClick={() => void retryMembershipKpiCounts()}
            className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-4 text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
            data-testid="sales-analytics-sales-analytics-all-memberships-retry-membership-kpi-counts"
          >
            {t('sales.AdminRepair.retry')}
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpiCards.map(({ filter, label, count, icon: Icon, color, bg, activeBorder }, kpiIndex) => (
          <button
            type="button"
            key={filter}
            aria-pressed={activeFilter === filter}
            onClick={() => setMembershipFilter(filter)}
            className={`min-h-11 min-w-11 text-start p-4 rounded-xl border-2 motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 ease-in-out bg-card hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
              activeFilter === filter ? `${activeBorder} shadow-card` : 'border-border'
            }`}
            data-testid={`admin_sales-admin_sales-all-memberships-click-map115-${kpiIndex}-1`}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${bg}`}>
                <Icon size={18} strokeWidth={2} className={color} aria-hidden="true" />
              </div>
              <span className="text-xs font-medium text-secondary">{label}</span>
            </div>
            <div className={`text-2xl font-bold tabular-nums ${activeFilter === filter ? color : 'text-text-primary'}`}>
              {count === null ? (membershipKpiCountsPending ? t('sales.AdminRepair.loadingCount') : displayValue(null)) : count}
            </div>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div className="max-h-160 overflow-x-auto overflow-y-auto">
        <table data-admin-responsive-table className="w-full md:min-w-200 text-sm max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
          <thead>
            <tr className="sticky top-0 z-10 bg-floating border-b border-border">
              {tableHeaders.map((heading, headingIndex) => (
                <th
                  key={heading}
                  scope="col"
                  className={`text-start text-xs font-semibold text-secondary uppercase tracking-wider px-4 py-3 whitespace-nowrap ${
                    headingIndex === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''
                  }`}
                >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {allMemberships.map((row: Member, rowIndex) => {
                const daysLeft = getAdminSalesMembershipsDaysLeft(row.expiryDate);
                return (
                  <tr key={row.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                    <td className="px-4 py-3 text-sm font-medium text-text-primary sticky start-0 bg-card border-e border-border">
                      <div className="flex items-center gap-2">
                        <Link
                          href={ADMIN_SALES_MEMBERSHIPS_ROUTES.memberDirectorySearch(row.name)}
                          className="inline-flex min-h-11 items-center hover:underline hover:text-primary-text motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                          title={t('sales_memberships.viewMemberTitle')}
                        >
                          {displayValue(row.name)}
                        </Link>
                        <CopyButton text={row.name} label={t('sales_memberships.copyName')} />
                        {row.pendingAmount > 0 && (
                          <Link
                            href={ADMIN_SALES_MEMBERSHIPS_ROUTES.pendingPaymentsSearch(row.name)}
                            className="inline-flex min-h-11 items-center px-2 py-0.5 text-xs font-bold rounded bg-danger-bg text-danger-text border border-border hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base"
                            title={t('sales_memberships.pendingDuesTitle', {
                              amount: AdminSalesFormatCurrency(row.pendingAmount, row.currencyCode, locale),
                            })}
                          >
                            {t('sales_memberships.duesLabel')}
                          </Link>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary">
                      {displayValue(row.plan?.name ?? t('sales_memberships.planFallback', { id: row.planId }))}
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary whitespace-nowrap">{formatDate(row.startDate || row.joinDate, locale)}</td>
                    <td className="px-4 py-3 text-sm text-secondary whitespace-nowrap">{formatDate(row.expiryDate, locale)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex w-fit text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                          row.status?.toLowerCase() === ADMIN_SALES_MEMBERSHIP_STATUS.ACTIVE
                            ? 'bg-success-bg text-success-text'
                            : 'bg-danger-bg text-danger-text'
                        }`}
                        data-testid={`admin_sales-adminsalesallmemberships-status-1-map151-${rowIndex}-1`}
                      >
                        {(() => {
                          const statusKey = ADMIN_SALES_MEMBERSHIP_STATUS_LABEL_KEYS[row.status?.toLowerCase() ?? ''];
                          return statusKey ? t(statusKey) : displayValue(row.status);
                        })()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums font-medium text-text-primary whitespace-nowrap">
                      {AdminSalesFormatCurrency(row.paidAmount || 0, row.currencyCode, locale)}
                    </td>
                    <td className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${getDaysLeftColorClass(daysLeft)}`}>
                      {!Number.isFinite(daysLeft)
                        ? displayValue(null)
                        : daysLeft <= 0
                          ? t('sales.admin_sales_all_memberships.auto_112a3f9892')
                          : t('sales_memberships.daysLeftShort', { days: daysLeft })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {allMemberships.length === 0 && (
        <AdminSalesEmptyState
          message={t('sales.AdminSalesAllMemberships.auto_4b31b4cf4c')}
          subtext={t('sales.admin_sales_all_memberships.auto_7f704f07a0')}
        />
      )}

      <div className="pt-2 border-t border-border">
        <AdminNavigationLayoutPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
