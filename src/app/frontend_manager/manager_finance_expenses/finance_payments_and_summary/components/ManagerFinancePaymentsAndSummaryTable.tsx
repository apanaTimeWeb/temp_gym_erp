// RESPONSIBILITY: Renders ManagerFinancePaymentsAndSummaryTable's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';

import Link from 'next/link';
import { Printer, Banknote } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';
import CopyButton from '@/components/ui/CopyButton';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructurePaginationDefaults';
import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureFromManagerMinorUnits';

import ManagerFinancePaymentsAndSummaryEmptyState from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/components/ManagerFinancePaymentsAndSummaryEmptyState';
import { MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_PAYMENT_STATUS_PAID, MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_PAYMENT_STATUS_REFUNDED } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/constants/manager_finance_payments_and_summary.constants';
import { MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_METHOD_STYLES, PAYMENTS_TABLE_HEADER_KEYS } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/constants/manager_finance_payments_and_summary_shared.constants';
import { useManagerFinancePaymentsAndSummaryLogic } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/hooks/useManagerFinancePaymentsAndSummaryLogic';
import { useManagerFinancePaymentsAndSummaryUiStore } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/state/useManagerFinancePaymentsAndSummaryUiStore';
import { ManagerFinancePaymentsAndSummaryDisplayValue, ManagerFinancePaymentsAndSummaryFormatCurrency, ManagerFinancePaymentsAndSummaryFormatDate, ManagerFinancePaymentsAndSummaryMaskSensitiveData } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryFormatters';

const TABLE_COLUMN_COUNT = 8;

/** @description Renders the ManagerFinancePaymentsAndSummaryTable component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (7 documented module/import dependencies).. @edge-case Preserves empty state. */
export default function ManagerFinancePaymentsAndSummaryTable() {
  const t = useTranslations('MANAGER_FINANCE_PAYMENTS_AND_SUMMARY');
  const locale = useLocale();

  const { payments, totalPayments, currentPage, setCurrentPage, printReceipt } = useManagerFinancePaymentsAndSummaryLogic();
  const setShowModal = useManagerFinancePaymentsAndSummaryUiStore((s) => s.setShowModal);
  const setPaymentPrefill = useManagerFinancePaymentsAndSummaryUiStore((s) => s.setPaymentPrefill);
  const totalPages = Math.ceil(totalPayments / MANAGER_ITEMS_PER_PAGE);
  const tableHeaders = PAYMENTS_TABLE_HEADER_KEYS.map((key) => t(key));

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="max-h-160 overflow-auto" role="region" aria-label={t('COPY_PAYMENTS')} tabIndex={0}>
        <ManagerInfrastructureResponsiveTable labels={tableHeaders}>
          <table className="w-full text-start border-collapse">
            <thead className="sticky top-0 z-20 bg-surface-highlight border-b border-border">
              <tr>
                {tableHeaders.map((headerLabel, index) => (
                  <th
                    key={PAYMENTS_TABLE_HEADER_KEYS[index]}
                    className={`text-start text-xs font-semibold text-text-secondary uppercase tracking-wider px-4 py-3 whitespace-nowrap ${
                      index === 0 ? 'sticky start-0 z-30 bg-surface-highlight border-e border-border' : ''
                    }`}
                  >
                    {headerLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT} className="p-0">
                    <ManagerFinancePaymentsAndSummaryEmptyState />
                  </td>
                </tr>
              ) : (
                payments.map((p, mapIndex) => {
                  const ms = MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_METHOD_STYLES[p.method] ?? { bg: 'bg-input', text: 'text-text-secondary' };
                  return (
                    <tr key={p.id} className="hover:bg-surface-hover transition-colors group">
                      <td className="sticky start-0 z-10 bg-card border-e border-border px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-text-primary">{p.invoiceNumber}</span>
                          <CopyButton value={p.invoiceNumber} label={t('COPY_COPY_INVOICE_NUMBER')} />
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {p.member?.name ? (
                          <Link href={`/frontend_manager/manager_members/members_directory?search=${encodeURIComponent(p.member.name)}`} className="text-sm font-semibold text-text-primary hover:text-primary hover:underline">
                            {p.member.name}
                          </Link>
                        ) : (
                          <p className="text-sm font-semibold text-text-primary">{ManagerFinancePaymentsAndSummaryDisplayValue(p.member?.name)}</p>
                        )}
                        <p className="text-xs text-text-secondary">{ManagerFinancePaymentsAndSummaryMaskSensitiveData(p.member?.email, 'email')}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">{ManagerFinancePaymentsAndSummaryDisplayValue(p.member?.plan?.name)}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-success-text tabular-nums whitespace-nowrap">{ManagerFinancePaymentsAndSummaryFormatCurrency(p.amount, ManagerEnvConfig.currencyCode, locale)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${ms.bg} ${ms.text}`}>{p.method}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                          p.status === MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_PAYMENT_STATUS_PAID
                            ? 'bg-success-bg text-success-text'
                            : p.status === MANAGER_FINANCE_PAYMENTS_AND_SUMMARY_PAYMENT_STATUS_REFUNDED
                            ? 'bg-warning-bg text-warning-text'
                            : 'bg-danger-bg text-danger-text'
                        }`} data-testid={`manager_finance-managerfinancetable-status-${p.id}`}>{p.status}</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">
                        {ManagerFinancePaymentsAndSummaryFormatDate(p.paidAt, locale)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {(p.status === 'DUE' || p.status === 'PARTIAL' || p.status === 'PENDING') && (
                            <button
                              className="min-h-11 min-w-11 p-2 flex items-center justify-center rounded-lg bg-warning-bg text-warning-text hover:bg-warning hover:text-on-warning border border-warning motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none cursor-pointer"
                              data-testid={`manager_finance-managerfinancetable-button-collect-due-${p.id}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                setPaymentPrefill({
                                  memberId: String(p.memberId || ''),
                                  amount: ManagerInfrastructureFromManagerMinorUnits(Number(p.amount || 0)),
                                  paymentType: 'DUE_SETTLEMENT',
                                  notes: t('COPY_DUE_SETTLEMENT_NOTES', { value: p.invoiceNumber }),
                                });
                                setShowModal(true);
                              }}
                              title={t('COPY_COLLECT_DUE_PAYMENT')}
                              aria-label={t('COPY_COLLECT_DUE_FOR_INVOICE', { value: p.invoiceNumber })}
                              type="button"
                            >
                              <Banknote size={18} strokeWidth={2} aria-hidden="true" />
                            </button>
                          )}
                          <button
                            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 p-2 flex items-center justify-center rounded-lg bg-input text-text-secondary hover:bg-primary-subtle hover:text-primary motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer"
                            data-testid={`manager_finance-finance-managerfinancetable-button-print-receipt-${mapIndex}`}
                            onClick={(event) => { event.stopPropagation(); printReceipt(p.id); }}
                            title={t("COPY_PRINT_RECEIPT")}
                            aria-label={t("TEXT_PRINT_RECEIPT_FOR_INVOICE", { value: p.invoiceNumber })}
                            type="button"
                          >
                            <Printer size={18} strokeWidth={2} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </ManagerInfrastructureResponsiveTable>
      </div>
      <div className="border-t border-border px-4 py-3 bg-card">
        <ManagerPagination data-testid="manager_finance-managerfinancetable-managerpagination-1"
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalPayments}
          itemsPerPage={MANAGER_ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
