"use client";
// RESPONSIBILITY: Renders the read-only paginated Finance payment history returned by TanStack Query.
// DATA FLOW: feature data/state and user input → AdminFinanceOverviewPaymentsTable → accessible UI/events routed to owning hooks

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronsUpDown, ChevronUp, Plus, RotateCcw } from 'lucide-react';
import AdminFinancePaymentsRecordModal from '@/app/frontend_admin/admin_finance/finance_payments/components/payments_table/AdminFinancePaymentsRecordModal';
import AdminFinancePaymentsRefundModal, { type RefundPaymentTarget } from '@/app/frontend_admin/admin_finance/finance_payments/components/payments_table/AdminFinancePaymentsRefundModal';
import { useLocale, useTranslations } from 'next-intl';
import { CopyButton } from '@/components/ui/CopyButton';
import AdminFinanceEmptyState from '@/app/frontend_admin/admin_finance/finance_payments/components/empty_state/AdminFinancePaymentsEmptyState';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentsPagination';
import { ADMIN_FINANCE_PAYMENTS_ROUTES } from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';
import {
  FINANCE_ITEMS_PER_PAGE,
  FINANCE_METHOD_STYLES,
  FINANCE_PAYMENT_METHOD_LABEL_KEYS,
  FINANCE_PAYMENT_STATUS_LABEL_KEYS,
  FINANCE_PAYMENT_TABLE_HEADER_LABEL_KEYS,
  FINANCE_STATUS_STYLES,
  PAYMENTS_TABLE_HEADERS,
} from '@/app/frontend_admin/admin_finance/finance_payments/constants/AdminFinancePaymentsConstants';
import { ADMIN_FINANCE_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_payments/constants/AdminFinancePaymentsQueryKeys';
import { useAdminFinanceLogic } from '@/app/frontend_admin/admin_finance/finance_payments/hooks/useAdminFinancePaymentsLogic';
import type { AdminFinanceSortDirection } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsSortTypes';
import type { AdminFinancePaymentSortKey } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsUiTypes';
import { displayValue } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsDisplayValue';
import { AdminFinanceFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsFormatCurrency';
import { formatDate } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsFormatters';

const TABLE_COLUMN_COUNT = 7;
const PAYMENT_SORT_KEYS: AdminFinancePaymentSortKey[] = ['invoiceNo', 'member', 'amount', 'method', 'status', 'paidAt'];

function normalizeMethodKey(raw: string): string {
  const upper = raw.toUpperCase();
  if (upper === 'UPI') return 'UPI';
  if (upper === 'CASH') return 'Cash';
  if (upper === 'CARD') return 'Card';
  if (upper === 'NETBANKING' || upper === 'BANK_TRANSFER' || upper === 'ONLINE_GATEWAY' || upper === 'CHEQUE') return 'NetBanking';
  return raw;
}

function resolveStatusStyle(raw: string): { bg: string; text: string } {
  if (FINANCE_STATUS_STYLES[raw]) return FINANCE_STATUS_STYLES[raw];
  const upper = raw.toUpperCase();
  if (upper === 'PAID' || upper === 'COMPLETED' || upper === 'SETTLED') return { bg: 'bg-success-bg', text: 'text-success-text' };
  if (upper === 'FAILED' || upper === 'REVERSED' || upper === 'DUE') return { bg: 'bg-danger-bg', text: 'text-danger-text' };
  if (upper === 'PENDING' || upper === 'PARTIAL' || upper === 'REFUNDED') return { bg: 'bg-warning-bg', text: 'text-warning-text' };
  return { bg: 'bg-input', text: 'text-secondary' };
}

export default function AdminFinanceOverviewPaymentsTable() {
  const locale = useLocale();
  const t = useTranslations();
  const queryClient = useQueryClient();

  const { payments, totalPayments, paymentsStatus, loadAll, currentPage, setCurrentPage } = useAdminFinanceLogic();
  const [sortKey, setSortKey] = useState<AdminFinancePaymentSortKey>('paidAt');
  const [sortDir, setSortDir] = useState<AdminFinanceSortDirection>('desc');
  const [refundTarget, setRefundTarget] = useState<RefundPaymentTarget | null>(null);
  const [showRecordModal, setShowRecordModal] = useState(false);

  const sortedPayments = useMemo(
    () =>
      [...payments].sort((a, b) => {
        const av = sortKey === 'member' ? a.member?.name : a[sortKey];
        const bv = sortKey === 'member' ? b.member?.name : b[sortKey];
        const result =
          typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true });
        return sortDir === 'asc' ? result : -result;
      }),
    [payments, sortKey, sortDir],
  );

  const handleSort = (key: AdminFinancePaymentSortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalPayments / FINANCE_ITEMS_PER_PAGE));

  const renderTableHeader = (testIdPrefix: string) => (
    <thead className="sticky top-0 z-10 bg-floating text-secondary">
      <tr className="border-b border-border">
        {PAYMENTS_TABLE_HEADERS.map((header, index) => {
          const key = PAYMENT_SORT_KEYS[index];
          const label = t(FINANCE_PAYMENT_TABLE_HEADER_LABEL_KEYS[header]);
          return (
            <th
              key={header}
              scope="col"
              aria-sort={key ? (sortKey === key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
              className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider whitespace-nowrap ${
                index === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border text-start' : index === 2 ? 'text-end' : 'text-start'
              }`}
            >
              {label}
              {key && (
                <button
                  type="button"
                  onClick={() => handleSort(key)}
                  className="min-h-11 min-w-11 ms-1 inline-flex align-middle items-center justify-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95"
                  aria-label={t('admin_finance_payments_table.auto_sortBy', { header: label })}
                  title={t('admin_finance_payments_table.auto_sortBy', { header: label })}
                  data-testid={`${testIdPrefix}-${index}-1`}
                >
                  {sortKey === key ? (
                    sortDir === 'asc' ? (
                      <ChevronUp size={18} className="text-text-primary" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={18} className="text-text-primary" strokeWidth={2} aria-hidden="true" />
                    )
                  ) : (
                    <ChevronsUpDown size={18} className="text-disabled" strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              )}
            </th>
          );
        })}
        <th scope="col" className="px-4 py-3 text-end text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
          Actions
        </th>
      </tr>
    </thead>
  );

  if (paymentsStatus === 'pending') {
    return (
      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div
          className="md:max-h-160 md:overflow-auto"
          aria-busy="true"
          aria-label={t('finance.admin_finance_payments_table.text_bc48c55226')}
        >
          <table className="w-full md:min-w-200 border-collapse">
            {renderTableHeader('admin_finance-admin_finance-payments-table-click-map40')}
            <tbody className="divide-y divide-border">
              {['payment-s1', 'payment-s2', 'payment-s3', 'payment-s4', 'payment-s5'].map((rowKey) => (
                <tr key={rowKey} className="motion-safe:animate-pulse motion-safe:duration-base">
                  {PAYMENTS_TABLE_HEADERS.map((header, cIdx) => (
                    <td
                      key={header}
                      className={`px-4 py-4 ${cIdx === 0 ? 'sticky start-0 bg-card border-e border-border' : ''}`}
                    >
                      <div className="h-4 rounded bg-skeleton-base" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (paymentsStatus === 'error') {
    return (
      <div role="alert" className="rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-card">
        <p className="font-medium text-danger-text">{t('finance.admin_finance_payments_table.text_18d540a249')}</p>
        <p className="mt-1 text-sm text-secondary">{t('finance.admin_finance_payments_table.text_11ee134422')}</p>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="mt-3 min-h-11 min-w-11 rounded-lg border border-border px-4 font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="finance-overview-finance-overview-payments-table-admin-finance-tabs-retry"
        >
          {t('finance.admin_finance_tabs.retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button
          type="button"
          data-testid="admin_finance-record-payment-open"
          onClick={() => setShowRecordModal(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          Record Payment
        </button>
      </div>
      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="md:max-h-160 md:overflow-auto">
        <table data-admin-responsive-table className="w-full md:min-w-200 border-collapse max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
          {renderTableHeader('admin_finance-admin_finance-payments-table-click-2-map63')}
          <tbody className="divide-y divide-border">
            {payments.length === 0 ? (
              <tr>
                <td colSpan={TABLE_COLUMN_COUNT}>
                  <AdminFinanceEmptyState
                    title={t('finance.admin_finance_payments_table.text_c1f531f996')}
                    description={t('finance.admin_finance_payments_table.auto_ee688868e5')}
                  />
                </td>
              </tr>
            ) : (
              sortedPayments.map((payment) => {
                const methodKey = normalizeMethodKey(payment.method);
                const methodStyle = FINANCE_METHOD_STYLES[methodKey] ?? { bg: 'bg-input', text: 'text-secondary' };
                const statusStyle = resolveStatusStyle(payment.status);
                return (
                  <tr key={payment.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast group">
                    <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border px-4 py-3 text-sm font-mono text-secondary md:whitespace-nowrap">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="min-w-0 break-all md:break-normal">{displayValue(payment.invoiceNo)}</span>
                        <CopyButton text={payment.invoiceNo} label={payment.invoiceNo} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-text-primary">
                      {payment.member?.name ? (
                        <Link
                          href={`${ADMIN_FINANCE_PAYMENTS_ROUTES.memberDirectory}?search=${encodeURIComponent(payment.member.name)}`}
                          className="hover:underline hover:text-primary-text motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                          title={t('finance.admin_finance_payments_table.viewMember')}
                        >
                          {payment.member.name}
                        </Link>
                      ) : (
                        t('finance.admin_finance_payments_table.memberFallback', { memberId: payment.memberId })
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm font-bold text-success-text text-start md:text-end tabular-nums whitespace-nowrap">
                      <span>{AdminFinanceFormatCurrency(payment.amount, payment.currency, locale)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold ${methodStyle.bg} ${methodStyle.text}`}
                        data-testid="finance-overview-finance-overview-payments-table-status-badge"
                      >
                        {FINANCE_PAYMENT_METHOD_LABEL_KEYS[methodKey]
                          ? t(FINANCE_PAYMENT_METHOD_LABEL_KEYS[methodKey] as string)
                          : payment.method}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}
                        data-testid="finance-overview-finance-overview-payments-table-status-badge-2"
                      >
                        {FINANCE_PAYMENT_STATUS_LABEL_KEYS[payment.status]
                          ? t(FINANCE_PAYMENT_STATUS_LABEL_KEYS[payment.status] as string)
                          : payment.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary whitespace-nowrap tabular-nums">
                      {formatDate(payment.paidAt, locale)}
                    </td>
                    <td className="px-4 py-3 text-end whitespace-nowrap">
                      {['PAID', 'COMPLETED', 'SETTLED', 'PARTIAL'].includes(payment.status.toUpperCase()) ? (
                        <button
                          type="button"
                          data-testid={`admin_finance-refund-btn-${payment.id}`}
                          onClick={() =>
                            setRefundTarget({
                              id: payment.id,
                              invoiceNo: payment.invoiceNo ?? payment.id,
                              amountMinor: payment.amount,
                              currency: payment.currency ?? 'INR',
                            })
                          }
                          aria-label={`Refund payment ${payment.invoiceNo}`}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-3 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                        >
                          <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
                          Refund
                        </button>
                      ) : (
                        <span className="text-xs text-secondary">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border p-4 bg-floating">
        <AdminNavigationLayoutPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalPayments}
          itemsPerPage={FINANCE_ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>
      {refundTarget && (
        <AdminFinancePaymentsRefundModal
          target={refundTarget}
          onClose={() => setRefundTarget(null)}
          onSuccess={() => {
            void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_QUERY_KEYS.all });
            void loadAll();
          }}
        />
      )}
      <AdminFinancePaymentsRecordModal
        open={showRecordModal}
        onClose={() => setShowRecordModal(false)}
        onSuccess={() => {
          void queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_QUERY_KEYS.all });
          void loadAll();
        }}
      />
    </div>
    </div>
  );
}
