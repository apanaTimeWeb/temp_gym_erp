// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
'use client';

import { CheckCircle2, Edit, ExternalLink, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructurePaginationDefaults';
import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';
import ManagerTableSkeleton from '@/components/ui/manager_table_skeleton/ManagerTableSkeleton';
import CopyButton from '@/components/ui/CopyButton';

import ManagerExpenseRegisterAndReportingEmptyState from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/components/ManagerExpenseRegisterAndReportingEmptyState';
import {
  EXPENSE_ALL_STATUS_FILTER,
  EXPENSE_CATEGORY_LABEL_KEYS,
  EXPENSE_PENDING_STATUS,
  EXPENSE_STATUS_STYLES,
} from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/constants/manager_expense_register_and_reporting_shared.constants';
import { useManagerExpenseRegisterAndReportingLogic } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingLogic';
import { useExpensesListQuery } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingQueries';
import { getManagerExpenseRegisterAndReportingErrorMessage } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/manager_expense_register_and_reporting.domain_error';
import {
  ManagerExpenseRegisterAndReportingFormatCurrency,
  ManagerExpenseRegisterAndReportingFormatDate,
} from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/utils/ManagerExpenseRegisterAndReportingFormatters';

const TABLE_COLUMN_COUNT = 7;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatExpenseIdDisplay(id: string): string {
  return UUID_PATTERN.test(id) ? `#${id.slice(-6)}` : id;
}

function formatCategoryFallback(category: string): string {
  return category
    .trim()
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getSafeReceiptHref(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

/** @description Renders the paginated expenses ledger table with row confirmation actions and responsive mobile cards. @dependencies Responsive table adapter, pagination, confirmation modal, list query. @edge-case Preserves loading skeleton, empty state, error retry, and safe deletion retry. */
export default function ManagerExpenseRegisterAndReportingTable() {
  const t = useTranslations('MANAGER_EXPENSE_REGISTER_AND_REPORTING');
  const locale = useLocale();
  const { confirm } = useConfirm();
  const { search, statusFilter, currentPage, setCurrentPage, openEdit, deleteExpense, markAsPaid, range, startDate, endDate, saving } =
    useManagerExpenseRegisterAndReportingLogic();

  const { data, isPending, isError, error, refetch } = useExpensesListQuery({
    search,
    status: statusFilter !== EXPENSE_ALL_STATUS_FILTER ? statusFilter : '',
    page: currentPage.toString(),
    range,
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  });

  const expenses = data?.expenses || [];
  const totalExpenses = data?.total || 0;
  const totalPages = Math.ceil(totalExpenses / MANAGER_ITEMS_PER_PAGE);

  const tableHeaders = [
    t('COPY_TABLE_HEADER_ID'),
    t('COPY_TABLE_HEADER_TITLE'),
    t('COPY_TABLE_HEADER_CATEGORY'),
    t('COPY_TABLE_HEADER_AMOUNT'),
    t('COPY_TABLE_HEADER_DATE'),
    t('COPY_TABLE_HEADER_STATUS'),
    t('COPY_TABLE_HEADER_ACTIONS'),
  ];

  return (
    <div className="bg-card rounded-2xl shadow-card border border-border overflow-hidden flex flex-col h-full min-h-96">
      {isPending ? (
        <ManagerTableSkeleton rows={6} />
      ) : isError ? (
        <div role="alert" className="p-8 text-center text-danger-text flex flex-col items-center gap-3">
          <span>{getManagerExpenseRegisterAndReportingErrorMessage(error, t('TEXT_GENERIC_ERROR'))}</span>
          <button
            type="button"
            className="min-h-11 min-w-11 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            onClick={() => {
              void refetch();
            }}
          >
            {t('COPY_RETRY')}
          </button>
        </div>
      ) : (
        <>
          <div className="max-h-160 overflow-auto" role="region" aria-label={t('COPY_EXPENSES_2')} tabIndex={0}>
            <ManagerInfrastructureResponsiveTable labels={tableHeaders}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="sticky top-0 z-10 bg-floating border-b border-border">
                    {tableHeaders.map((headerLabel, hIdx) => (
                      <th
                        key={headerLabel}
                        className={`text-start text-xs font-semibold text-text-secondary uppercase tracking-wider px-3 py-3 whitespace-nowrap ${
                          hIdx === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''
                        }`}
                      >
                        {headerLabel}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {expenses.map((expense, mapIndex) => {
                    const statusStyle = EXPENSE_STATUS_STYLES[expense.status] || {
                      bg: 'bg-input',
                      text: 'text-text-secondary',
                    };
                    const categoryKey = EXPENSE_CATEGORY_LABEL_KEYS[expense.category];
                    const categoryLabel = categoryKey
                      ? t(categoryKey)
                      : expense.category?.trim()
                        ? formatCategoryFallback(expense.category)
                        : t('COPY_CATEGORY_MISCELLANEOUS');

                    return (
                      <tr key={expense.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                        <td className="px-3 py-3 text-sm font-bold font-mono text-text-primary whitespace-nowrap md:sticky md:start-0 md:z-10 bg-card md:border-e md:border-border tabular-nums">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span title={String(expense.id)} className="truncate">{formatExpenseIdDisplay(String(expense.id))}</span>
                            <CopyButton value={String(expense.id)} label={t('COPY_COPY_ID')} />
                          </div>
                        </td>
                        <td className="px-3 py-3 text-sm font-semibold text-text-primary whitespace-nowrap">
                          {expense.title}
                          {(expense.vendorName || expense.referenceNo || expense.paymentMode) && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              {expense.vendorName && (
                                <span className="text-xs font-medium text-text-secondary">
                                  {t('COPY_VENDOR_PREFIX')} {expense.vendorName}
                                </span>
                              )}
                              {expense.referenceNo && (
                                <span className="text-xs font-normal text-text-secondary">
                                  ({t('COPY_REF')} {expense.referenceNo})
                                </span>
                              )}
                              {expense.paymentMode && (
                                <span className="text-xs px-1.5 py-0.5 bg-input border border-border rounded text-text-secondary">
                                  {expense.paymentMode}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-sm text-text-secondary whitespace-nowrap">{categoryLabel}</td>
                        <td className="px-3 py-3 text-sm font-bold text-text-primary whitespace-nowrap tabular-nums">
                          {ManagerExpenseRegisterAndReportingFormatCurrency(expense.amount, ManagerEnvConfig.currencyCode, locale)}
                        </td>
                        <td className="px-3 py-3 text-sm text-text-secondary whitespace-nowrap tabular-nums">
                          {ManagerExpenseRegisterAndReportingFormatDate(expense.date, locale)}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span
                            data-testid={`manager_expenses-manager-expenses-table-status-${expense.id}`}
                            className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}
                          >
                            {expense.status === 'PAID' ? t('COPY_STATUS_PAID') : t('COPY_STATUS_PENDING')}
                          </span>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {expense.status === EXPENSE_PENDING_STATUS && (
                              <button
                                type="button"
                                disabled={saving}
                                aria-label={t('COPY_MARK_AS_PAID_1')}
                                title={t('COPY_MARK_AS_PAID_1')}
                                data-testid={`manager_expenses-expenses-managerexpensestable-button-mark-as-paid-${mapIndex}`}
                                className="min-h-11 min-w-11 p-2 inline-flex items-center justify-center rounded-lg bg-success-bg text-success-text hover:bg-surface-hover disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                                onClick={async () => {
                                  const ok = await confirm({
                                    title: t('COPY_MARK_AS_PAID_2'),
                                    message: t('TEXT_MARK_EXPENSE_PAID_MESSAGE', { value: expense.title }),
                                    confirmText: t('COPY_MARK_PAID'),
                                  });
                                  if (ok) void markAsPaid(expense.id);
                                }}
                              >
                                <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
                              </button>
                            )}
                            {(() => {
                              const safeHref = getSafeReceiptHref(expense.receiptUrl);
                              if (!safeHref) return null;
                              return (
                                <a
                                  data-testid={`manager_expenses-expenses-managerexpensestable-a-view-receipt-${mapIndex}`}
                                  href={safeHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={t('COPY_VIEW_RECEIPT')}
                                  title={t('COPY_VIEW_RECEIPT')}
                                  className="min-h-11 min-w-11 p-2 inline-flex items-center justify-center rounded-lg bg-input text-text-secondary hover:bg-primary-subtle motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                                >
                                  <ExternalLink size={18} strokeWidth={2} aria-hidden="true" />
                                </a>
                              );
                            })()}
                            <button
                              type="button"
                              aria-label={t('COPY_EDIT')}
                              title={t('COPY_EDIT')}
                              data-testid={`manager_expenses-expenses-managerexpensestable-button-edit-${mapIndex}`}
                              className="min-h-11 min-w-11 p-2 inline-flex items-center justify-center rounded-lg bg-input text-text-secondary hover:bg-primary-subtle motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                              onClick={() => openEdit(expense)}
                            >
                              <Edit size={18} strokeWidth={2} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              aria-label={t('COPY_DELETE_1')}
                              title={t('COPY_DELETE_1')}
                              data-testid={`manager_expenses-expenses-managerexpensestable-button-delete-${mapIndex}`}
                              className="min-h-11 min-w-11 p-2 inline-flex items-center justify-center rounded-lg bg-danger text-on-danger hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-[opacity,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                              onClick={async () => {
                                const ok = await confirm({
                                  title: t('COPY_DELETE_EXPENSE'),
                                  message: t('TEXT_DELETE_EXPENSE_CONFIRM_MESSAGE', { value: expense.title }),
                                  type: 'danger',
                                  confirmText: t('COPY_DELETE_2'),
                                });
                                if (ok) {
                                  try {
                                    await deleteExpense(expense.id);
                                  } catch {
                                    /* The owning mutation reports failure; keep row intact for retry. */
                                  }
                                }
                              }}
                            >
                              <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {expenses.length === 0 && !isPending && (
                    <tr>
                      <td colSpan={TABLE_COLUMN_COUNT} className="p-0 border-b-0">
                        <ManagerExpenseRegisterAndReportingEmptyState />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </ManagerInfrastructureResponsiveTable>
          </div>
          {totalPages > 1 && (
            <div className="border-t border-border p-4 bg-card">
              <ManagerPagination
                data-testid="manager_expenses-managerexpensestable-managerpagination-1"
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalExpenses}
                itemsPerPage={MANAGER_ITEMS_PER_PAGE}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
