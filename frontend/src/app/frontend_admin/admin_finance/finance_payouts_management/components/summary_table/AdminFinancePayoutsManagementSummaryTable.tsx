"use client";
// RESPONSIBILITY: Renders the Admin payout summary with server-side filtering, pagination, and sortable headers.
// DATA FLOW: feature data/state and user input → AdminFinancePayoutsManagementSummaryTable → accessible UI/events routed to owning hooks

import { useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { Check, CheckCircle, Clock, Loader2, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { z } from 'zod';
import { CopyButton } from '@/components/ui/CopyButton';
import { apiFetch } from '@/lib/api';
import { toast } from '@/lib/toast';
import AdminFinancePayoutsManagementEmptyState from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/empty_state/AdminFinancePayoutsManagementEmptyState';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/AdminFinancePayoutsManagementPagination';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/searchable_dropdown/AdminFinancePayoutsManagementSearchableDropdown';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/AdminFinancePayoutsManagementTableSkeleton';
import AdminPayoutsSummaryTableSortIcon from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/summary_table/AdminFinancePayoutsManagementSummaryTableSortIcon';
import { ADMIN_PAYOUTS_API, ADMIN_PAYOUTS_ROUTES } from '@/app/frontend_admin/admin_finance/finance_payouts_management/config/admin_finance_payouts_management.url_config';
import { ADMIN_PAYOUTS_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_payouts_management/constants/AdminFinancePayoutsManagementQueryKeys';
import {
  PAYOUT_GYM_OPTIONS,
  PAYOUT_MONTH_OPTIONS,
  PAYOUT_STATUS_LABEL_KEYS,
  PAYOUT_STATUS_OPTIONS,
  PAYOUT_STATUS_STYLES,
  PAYOUT_STATUS_VALUES,
  PAYOUT_SUMMARY_COLUMN_OPTIONS,
  PAYOUTS_ITEMS_PER_PAGE,
} from '@/app/frontend_admin/admin_finance/finance_payouts_management/constants/AdminFinancePayoutsManagementConstants';
import { useAdminPayoutsLogic } from '@/app/frontend_admin/admin_finance/finance_payouts_management/hooks/useAdminFinancePayoutsManagementLogic';
import { AdminPayoutsFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payouts_management/utils/AdminFinancePayoutsManagementFormatCurrency';

const TABLE_COLUMN_COUNT = 9;
const NUMERIC_SUMMARY_KEYS = new Set(['grossRevenue', 'staffPayroll', 'operationalExpenses', 'platformFee', 'netProfit']);
const payoutDecisionSchema = z.object({ id: z.string(), status: z.string() });

export default function AdminFinancePayoutsManagementSummaryTable() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const tableColumns = PAYOUT_SUMMARY_COLUMN_OPTIONS.map((column) => ({ ...column, label: t(column.labelKey) }));

  const formatAmount = (val: number | undefined, currency?: string) =>
    val == null || !Number.isFinite(val) ? '—' : AdminPayoutsFormatCurrency(val, currency, locale);

  const logic = useAdminPayoutsLogic();

  const handlePayoutDecision = async (id: string, action: 'settle' | 'reject') => {
    setBusyId(id);
    try {
      const endpoint = action === 'settle' ? ADMIN_PAYOUTS_API.settle(id) : ADMIN_PAYOUTS_API.reject(id);
      const res = await apiFetch(endpoint, {
        method: 'PATCH',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({}),
        dataSchema: payoutDecisionSchema,
      });
      if (!res.success) {
        toast.error(res.message || 'Unable to update payout.', { id: `payout-err-${id}` });
        return;
      }
      toast.success(action === 'settle' ? 'Payout settled (PAID).' : 'Payout rejected.', { id: `payout-ok-${id}` });
      await queryClient.invalidateQueries({ queryKey: ADMIN_PAYOUTS_QUERY_KEYS.all });
      await logic.retryPayouts();
    } catch (err: unknown) {
      toast.error(err instanceof Error && err.message ? err.message : 'Unable to update payout.', { id: `payout-err-${id}` });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <div className="w-full sm:w-44">
          <AdminNavigationLayoutSearchableDropdown
            options={PAYOUT_MONTH_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
            value={logic.monthFilter}
            onChange={(val) => logic.setMonthFilter(String(val))}
            placeholder={t('payouts.admin_payouts_summary_table.text_be46153ca6')}
            testId="admin_payouts-admin_payouts-summary-table-change"
          />
        </div>
        <div className="w-full sm:w-40">
          <AdminNavigationLayoutSearchableDropdown
            options={PAYOUT_GYM_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
            value={logic.gymFilter}
            onChange={(val) => logic.setGymFilter(String(val))}
            placeholder={t('payouts.admin_payouts_summary_table.text_1ea6687cfe')}
            testId="admin_payouts-admin_payouts-summary-table-change-2"
          />
        </div>
        <div className="w-full sm:w-40">
          <AdminNavigationLayoutSearchableDropdown
            options={PAYOUT_STATUS_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
            value={logic.statusFilter}
            onChange={(val) => logic.setStatusFilter(String(val))}
            placeholder={t('payouts.admin_payouts_summary_table.text_6b308de777')}
            testId="admin_payouts-admin_payouts-summary-table-change-3"
          />
        </div>
      </div>

      {logic.status === 'pending' ? (
        <AdminNavigationLayoutTableSkeleton rows={6} cols={TABLE_COLUMN_COUNT} />
      ) : logic.status === 'error' ? (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-4 text-sm text-danger-text shadow-card">
          <p>{t('payouts.AdminRepair.loadError')}</p>
          <button
            type="button"
            onClick={() => void logic.retryPayouts()}
            className="mt-3 min-h-11 min-w-11 rounded-lg border border-border px-4 font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="payouts-management-payouts-management-summary-table-retry-payouts"
          >
            {t('payouts.AdminRepair.retry')}
          </button>
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
          <div className="md:max-h-160 md:overflow-auto">
            <table data-admin-responsive-table className="w-full md:min-w-200 text-start border-collapse max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
              <thead className="sticky top-0 z-10 bg-floating">
                <tr className="border-b border-border">
                  {tableColumns.map((h, __testIdIndex40) => {
                    const isNumeric = NUMERIC_SUMMARY_KEYS.has(h.key);
                    return (
                      <th
                        key={h.key}
                        scope="col"
                        aria-sort={logic.payoutSortKey === h.key ? (logic.payoutSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                        className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-secondary whitespace-nowrap ${
                          __testIdIndex40 === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border text-start' : isNumeric ? 'text-end' : 'text-start'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => logic.onPayoutSort(h.key)}
                          aria-label={h.label}
                          className="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded text-start hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                          data-testid={`admin_payouts-admin_payouts-summary-table-control-map40-${__testIdIndex40}-1`}
                        >
                          <div className="flex items-center gap-1.5">
                            {h.label}
                            <AdminPayoutsSummaryTableSortIcon column={h.key} sortKey={logic.payoutSortKey} sortDir={logic.payoutSortDir} />
                          </div>
                        </button>
                      </th>
                    );
                  })}
                  <th scope="col" className="px-4 py-3 text-end text-xs font-semibold uppercase tracking-wider text-secondary whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logic.payouts.length === 0 ? (
                  <tr>
                    <td colSpan={TABLE_COLUMN_COUNT}>
                      <AdminFinancePayoutsManagementEmptyState
                        title={t('payouts.admin_payouts_summary_table.text_f79b0cb03e')}
                        description={t('payouts.admin_payouts_summary_table.auto_76a79e50dc')}
                      />
                    </td>
                  </tr>
                ) : (
                  logic.payouts.map((p) => (
                    <tr key={p.id ?? `${p.gymId}-${p.month}`} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast group">
                      <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border px-4 py-3 text-sm font-medium text-text-primary">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Link
                            href={`${ADMIN_PAYOUTS_ROUTES.gymBranchDirectory}?search=${encodeURIComponent(p.gymName)}`}
                            className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                            title={t('payouts.admin_payouts_summary_table.viewGymDirectory', { gym: p.gymName })}
                          >
                            {p.gymName}
                          </Link>
                          <CopyButton text={p.gymName} label={p.gymName} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-secondary whitespace-nowrap tabular-nums">{p.month}</td>
                      <td className="px-4 py-3 text-sm text-text-primary font-medium text-start md:text-end tabular-nums whitespace-nowrap">
                        <span>{formatAmount(p.grossRevenue, p.currency)}</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-danger-text text-start md:text-end tabular-nums whitespace-nowrap">
                        <span>{formatAmount(p.staffPayroll, p.currency)}</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-danger-text text-start md:text-end tabular-nums whitespace-nowrap">
                        <span>{formatAmount(p.operationalExpenses, p.currency)}</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-secondary text-start md:text-end tabular-nums whitespace-nowrap">
                        <span>{formatAmount(p.platformFee, p.currency)}</span>
                      </td>
                      <td className="px-4 py-3 text-sm font-bold text-success-text text-start md:text-end tabular-nums whitespace-nowrap">
                        <span>{formatAmount(p.netProfit, p.currency)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex w-fit items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize whitespace-nowrap ${PAYOUT_STATUS_STYLES[p.payoutStatus]}`}
                          data-testid="payouts-management-payouts-management-summary-table-status-badge"
                        >
                          {p.payoutStatus === PAYOUT_STATUS_VALUES.PAID ? (
                            <CheckCircle size={18} strokeWidth={2} aria-hidden="true" />
                          ) : p.payoutStatus === PAYOUT_STATUS_VALUES.PROCESSING ? (
                            <Loader2 size={18} className="motion-safe:animate-spin motion-safe:duration-base motion-reduce:hidden" strokeWidth={2} aria-hidden="true" />
                          ) : (
                            <Clock size={18} strokeWidth={2} aria-hidden="true" />
                          )}
                          {' '}
                          {PAYOUT_STATUS_LABEL_KEYS[p.payoutStatus] ? t(PAYOUT_STATUS_LABEL_KEYS[p.payoutStatus] as string) : p.payoutStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-end whitespace-nowrap">
                        {p.id && (p.payoutStatus === PAYOUT_STATUS_VALUES.PENDING || p.payoutStatus === PAYOUT_STATUS_VALUES.PROCESSING) ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => void handlePayoutDecision(p.id!, 'settle')}
                              data-testid={`payout-settle-${p.id}`}
                              aria-label="Settle payout"
                              className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-success px-3 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                            >
                              {busyId === p.id ? <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={16} strokeWidth={2} aria-hidden="true" />}
                              Settle
                            </button>
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => void handlePayoutDecision(p.id!, 'reject')}
                              data-testid={`payout-reject-${p.id}`}
                              aria-label="Reject payout"
                              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-danger bg-danger-bg px-3 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                            >
                              <X size={16} strokeWidth={2} aria-hidden="true" />
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-secondary">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-border p-4 bg-floating">
            <AdminNavigationLayoutPagination
              currentPage={logic.currentPage}
              totalPages={logic.totalPages}
              onPageChange={logic.setCurrentPage}
              totalItems={logic.totalItems}
              itemsPerPage={PAYOUTS_ITEMS_PER_PAGE}
            />
          </div>
        </div>
      )}
    </div>
  );
}
