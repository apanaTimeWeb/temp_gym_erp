"use client";
// RESPONSIBILITY: Renders the tax-ready P&L statement with semantic sortable headers and independent loading/error states.
// DATA FLOW: feature data/state and user input → AdminFinancePayoutsManagementPnLStatement → accessible UI/events routed to owning hooks

import { useTranslations } from 'next-intl';
import { CopyButton } from '@/components/ui/CopyButton';
import AdminFinancePayoutsManagementEmptyState from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/empty_state/AdminFinancePayoutsManagementEmptyState';
import AdminPayoutsPnLStatementCell from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/pnl_statement/AdminFinancePayoutsManagementPnLStatementCell';
import AdminPayoutsPnLStatementSortIcon from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/pnl_statement/AdminFinancePayoutsManagementPnLStatementSortIcon';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/AdminFinancePayoutsManagementTableSkeleton';
import { useAdminPayoutsLogic } from '@/app/frontend_admin/admin_finance/finance_payouts_management/hooks/useAdminFinancePayoutsManagementLogic';
import type { PnlSortKey } from '@/app/frontend_admin/admin_finance/finance_payouts_management/types/AdminFinancePayoutsManagementTypes';

const TABLE_COLUMN_COUNT = 12;

export default function AdminFinancePayoutsManagementPnLStatement() {
  const t = useTranslations();
  const logic = useAdminPayoutsLogic();
  const headers: ReadonlyArray<{ key: PnlSortKey; label: string }> = [
    { key: 'gymName', label: t('payouts.AdminAuditRepair.gym') },
    { key: 'month', label: t('payouts.AdminAuditRepair.month') },
    { key: 'revenue', label: t('payouts.AdminAuditRepair.revenue') },
    { key: 'cogs', label: t('payouts.AdminAuditRepair.cogs') },
    { key: 'grossProfit', label: t('payouts.AdminAuditRepair.grossProfit') },
    { key: 'staffCost', label: t('payouts.AdminAuditRepair.staffCost') },
    { key: 'rentUtilities', label: t('payouts.AdminAuditRepair.rentUtilities') },
    { key: 'marketing', label: t('payouts.AdminAuditRepair.marketing') },
    { key: 'miscExpenses', label: t('payouts.AdminAuditRepair.misc') },
    { key: 'ebitda', label: t('payouts.AdminAuditRepair.ebitda') },
    { key: 'tax', label: t('payouts.AdminAuditRepair.tax') },
    { key: 'netProfit', label: t('payouts.AdminAuditRepair.netProfit') },
  ];

  if (logic.pnlStatus === 'pending') return <AdminNavigationLayoutTableSkeleton rows={4} cols={TABLE_COLUMN_COUNT} />;
  if (logic.pnlStatus === 'error') {
    return (
      <div role="alert" className="space-y-3 rounded-2xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
        <p>{t('payouts.AdminRepair.pnlLoadError')}</p>
        <button
          type="button"
          onClick={() => void logic.retryPnl()}
          className="min-h-11 min-w-11 rounded-lg border border-border px-4 font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="payouts-management-payouts-management-pn-l-statement-retry-pnl"
        >
          {t('payouts.AdminRepair.retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <div className="border-b border-border px-5 py-3 bg-floating">
        <p className="text-sm font-semibold text-text-primary">{t('payouts.admin_payouts_pnl_statement.text_587bef7062')}</p>
        <p className="mt-0.5 text-xs text-secondary">{t('payouts.admin_payouts_pnl_statement.text_b968ad7e9b')}</p>
      </div>
      <div className="md:max-h-160 md:overflow-auto">
        <table data-admin-responsive-table className="w-full md:min-w-240 text-start border-collapse max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
          <thead className="sticky top-0 z-10 bg-floating">
            <tr className="border-b border-border">
              {headers.map((header, idx) => (
                <th
                  key={header.key}
                  scope="col"
                  aria-sort={logic.pnlSortKey === header.key ? (logic.pnlSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-secondary ${
                    idx === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border text-start' : idx >= 2 ? 'text-end' : 'text-start'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => logic.onPnlSort(header.key)}
                    aria-label={header.label}
                    className="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded text-start hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    data-testid="payouts-management-payouts-management-pn-l-statement-on-pnl-sort"
                  >
                    <span>{header.label}</span>
                    <AdminPayoutsPnLStatementSortIcon column={header.key} sortKey={logic.pnlSortKey} sortDir={logic.pnlSortDir} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logic.pnlData.length === 0 ? (
              <tr>
                <td colSpan={TABLE_COLUMN_COUNT}>
                  <AdminFinancePayoutsManagementEmptyState
                    title={t('payouts.admin_payouts_pnl_statement.text_f19bc6d402')}
                    description={t('payouts.admin_payouts_pnl_statement.auto_55e2fbeab5')}
                  />
                </td>
              </tr>
            ) : (
              logic.pnlData.map((row) => (
                <tr key={`${row.gymId}-${row.month}`} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast group">
                  <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border px-4 py-3 text-sm font-medium text-text-primary">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span>{row.gymName}</span>
                      <CopyButton text={row.gymName} label={row.gymName} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-secondary whitespace-nowrap tabular-nums">{row.month}</td>
                  <AdminPayoutsPnLStatementCell value={row.revenue} currency={row.currency} />
                  <AdminPayoutsPnLStatementCell value={row.cogs} currency={row.currency} tone="text-danger-text" />
                  <AdminPayoutsPnLStatementCell value={row.grossProfit} currency={row.currency} />
                  <AdminPayoutsPnLStatementCell value={row.staffCost} currency={row.currency} tone="text-danger-text" />
                  <AdminPayoutsPnLStatementCell value={row.rentUtilities} currency={row.currency} tone="text-danger-text" />
                  <AdminPayoutsPnLStatementCell value={row.marketing} currency={row.currency} tone="text-danger-text" />
                  <AdminPayoutsPnLStatementCell value={row.miscExpenses} currency={row.currency} tone="text-danger-text" />
                  <AdminPayoutsPnLStatementCell value={row.ebitda} currency={row.currency} tone="text-info-text" />
                  <AdminPayoutsPnLStatementCell value={row.tax} currency={row.currency} tone="text-danger-text" />
                  <AdminPayoutsPnLStatementCell value={row.netProfit} currency={row.currency} tone="font-bold text-success-text" />
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
