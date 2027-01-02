"use client";
// RESPONSIBILITY: Renders Finance expense records from the module-owned server query, exposing documented category filtering and pagination.
// DATA FLOW: feature data/state and user input → AdminFinanceOverviewExpensesTable → accessible UI/events routed to owning hooks

import { useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { z } from 'zod';
import { CopyButton } from '@/components/ui/CopyButton';
import { apiFetch } from '@/lib/api';
import { toast } from '@/lib/toast';
import AdminFinanceEmptyState from '@/app/frontend_admin/admin_finance/finance_expenses/components/empty_state/AdminFinanceExpensesEmptyState';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_finance/finance_expenses/components/AdminFinanceExpensesPagination';
import { ADMIN_FINANCE_EXPENSES_API, ADMIN_FINANCE_EXPENSES_ROUTES } from '@/app/frontend_admin/admin_finance/finance_expenses/config/admin_finance_expenses.url_config';
import { ADMIN_FINANCE_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_expenses/constants/AdminFinanceExpensesQueryKeys';
import {
  EXPENSE_CATEGORIES,
  FINANCE_EXPENSE_CATEGORY_LABEL_KEYS,
  FINANCE_EXPENSE_CATEGORY_STYLES,
  FINANCE_EXPENSE_ITEMS_PER_PAGE,
} from '@/app/frontend_admin/admin_finance/finance_expenses/constants/AdminFinanceExpensesConstants';
import { useAdminFinanceLogic } from '@/app/frontend_admin/admin_finance/finance_expenses/hooks/useAdminFinanceExpensesLogic';
import type { Expense } from '@/app/frontend_admin/admin_finance/finance_expenses/types/AdminFinanceExpensesTypes';
import { displayValue } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesDisplayValue';
import { AdminFinanceFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesFormatCurrency';
import { formatDate } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesFormatters';

const TABLE_COLUMN_COUNT = 7;
const expenseDecisionSchema = z.object({ id: z.string(), status: z.string() });

function isSafeReceiptUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl, typeof window !== 'undefined' ? window.location.origin : 'https://invalid.local');
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
const TABLE_HEADING_KEYS = [
  'finance.admin_finance_expenses_table.date',
  'finance.admin_finance_expenses_table.category',
  'finance.admin_finance_expenses_table.branch',
  'finance.admin_finance_expenses_table.amount',
  'finance.admin_finance_expenses_table.notes',
  'finance.admin_finance_expenses_table.recordedBy',
] as const;

export default function AdminFinanceOverviewExpensesTable() {
  const locale = useLocale();
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const {
    expenses,
    totalExpenses,
    totalExpenseAmount,
    expensesCurrency,
    expenseCategory,
    expensePage,
    setExpenseCategory,
    setExpensePage,
    expensesStatus,
    loadAll,
  } = useAdminFinanceLogic();

  const handleExpenseDecision = async (expenseId: string, action: 'approve' | 'reject') => {
    setBusyId(expenseId);
    try {
      const endpoint = action === 'approve'
        ? ADMIN_FINANCE_EXPENSES_API.approve(expenseId)
        : ADMIN_FINANCE_EXPENSES_API.reject(expenseId);
      const res = await apiFetch(endpoint, {
        method: 'PATCH',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({}),
        dataSchema: expenseDecisionSchema,
      });
      if (!res.success) {
        toast.error(res.message || 'Unable to update expense status.', { id: `exp-err-${expenseId}` });
        return;
      }
      toast.success(
        action === 'approve' ? 'Expense approved.' : 'Expense rejected.',
        { id: `exp-ok-${expenseId}` },
      );
      await queryClient.invalidateQueries({ queryKey: ADMIN_FINANCE_QUERY_KEYS.all });
      await loadAll();
    } catch (err: unknown) {
      toast.error(err instanceof Error && err.message ? err.message : 'Unable to update expense status.', { id: `exp-err-${expenseId}` });
    } finally {
      setBusyId(null);
    }
  };

  const getExpenseStatusBadgeClass = (status: string): string => {
    const normalized = status.toUpperCase();
    if (normalized === 'APPROVED' || normalized === 'PAID') return 'bg-success-bg text-success-text';
    if (normalized === 'REJECTED') return 'bg-danger-bg text-danger-text';
    if (normalized === 'DRAFT') return 'bg-input text-secondary';
    return 'bg-warning-bg text-warning-text';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={expenseCategory}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => setExpenseCategory(e.target.value)}
            className="px-3 py-2 border border-border-input rounded-xl text-sm bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11 motion-safe:transition-colors motion-safe:duration-base focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            aria-label={t('finance.admin_finance_expenses_table.text_a78210146a')}
            data-testid="admin_finance-admin_finance-expenses-table-control"
          >
            <option value="All" data-testid="admin_finance-admin_finance-expenses-table-control-2">
              {t('finance.admin_finance_expenses_table.text_1fd266c217')}
            </option>
            {EXPENSE_CATEGORIES.map((category, __testIdIndex60) => (
              <option
                key={category}
                value={category}
                data-testid={`admin_finance-admin_finance-expenses-table-control-3-map60-${__testIdIndex60}-1`}
              >
                {t(FINANCE_EXPENSE_CATEGORY_LABEL_KEYS[category])}
              </option>
            ))}
          </select>
          <span className="text-sm text-secondary tabular-nums">
            {t('finance.admin_finance_expenses_table.text_d8e7170f94')}{' '}
            <span className="font-bold text-danger-text">
              {AdminFinanceFormatCurrency(totalExpenseAmount, expensesCurrency, locale)}
            </span>
          </span>
        </div>
        <span className="text-xs text-secondary">{t('finance.admin_finance_expenses_table.text_51b38f2fd6')}</span>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div className="md:max-h-160 md:overflow-auto">
          <table data-admin-responsive-table className="w-full md:min-w-200 text-start border-collapse max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
            <thead className="sticky top-0 z-10 bg-floating">
              <tr className="border-b border-border">
                {TABLE_HEADING_KEYS.map((heading, idx) => (
                  <th
                    key={heading}
                    className={`px-4 py-3 text-xs font-semibold text-secondary uppercase tracking-wider whitespace-nowrap ${
                      idx === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''
                    } ${idx === 3 ? 'text-end' : ''}`}
                  >
                    {t(heading)}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3 text-end text-xs font-semibold text-secondary uppercase tracking-wider whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {expensesStatus === 'pending' ? (
                ['expense-row-1', 'expense-row-2', 'expense-row-3', 'expense-row-4', 'expense-row-5'].map((key) => (
                  <tr key={key} className="motion-safe:animate-pulse motion-safe:duration-base">
                    {['expense-a', 'expense-b', 'expense-c', 'expense-d', 'expense-e', 'expense-f'].map((cell, cIdx) => (
                      <td
                        key={`${key}-${cell}`}
                        className={`px-4 py-4 ${cIdx === 0 ? 'max-md:static sticky start-0 bg-card md:border-e md:border-border' : ''}`}
                      >
                        <div className="h-4 rounded bg-skeleton-base" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : expensesStatus === 'error' ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT} className="px-4 py-8 text-center">
                    <p role="alert" className="text-danger-text">{t('finance.AdminFinanceLogic.genericError')}</p>
                    <button
                      type="button"
                      onClick={() => void loadAll()}
                      className="mt-2 min-h-11 rounded-lg border border-border px-4 font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      data-testid="finance-overview-finance-overview-expenses-table-admin-finance-tabs-retry"
                    >
                      {t('finance.admin_finance_tabs.retry')}
                    </button>
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT}>
                    <AdminFinanceEmptyState
                      title={t('finance.admin_finance_expenses_table.text_15f519954e')}
                      description={t('finance.admin_finance_expenses_table.auto_4508b993fb')}
                    />
                  </td>
                </tr>
              ) : (
                expenses.map((expense: Expense) => {
                  const branchDisplay = expense.branchName ?? expense.branchId;
                  const categoryKey = EXPENSE_CATEGORIES.find(
                    (cat) => cat.toUpperCase() === expense.category.toUpperCase(),
                  );
                  return (
                    <tr key={expense.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast group">
                      <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border px-4 py-3 text-sm font-semibold text-text-primary whitespace-nowrap tabular-nums">
                        {formatDate(expense.date, locale)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex w-fit text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${
                            categoryKey ? FINANCE_EXPENSE_CATEGORY_STYLES[categoryKey] : 'bg-input text-secondary'
                          }`}
                          data-testid="finance-overview-finance-overview-expenses-table-status-badge"
                        >
                          {t(categoryKey ? FINANCE_EXPENSE_CATEGORY_LABEL_KEYS[categoryKey] : 'finance.AdminAuditRepair.other')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-text-primary">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Link
                            href={`${ADMIN_FINANCE_EXPENSES_ROUTES.gymBranchDirectory}?search=${encodeURIComponent(branchDisplay)}`}
                            className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                            title={t('finance.admin_finance_expenses_table.viewBranch')}
                          >
                            {displayValue(branchDisplay)}
                          </Link>
                          <CopyButton text={branchDisplay} label={branchDisplay} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-bold text-danger-text text-start md:text-end tabular-nums">
                        <div>
                          <span>{AdminFinanceFormatCurrency(expense.amount, expense.currency, locale)}</span>
                          {(expense.status || expense.paymentMode) && (
                            <div className="flex flex-wrap items-center justify-start md:justify-end gap-1.5 mt-1">
                              {expense.status && (
                                <span
                                  className={`inline-flex w-fit text-xs font-bold px-2 py-0.5 rounded-full ${getExpenseStatusBadgeClass(expense.status)}`}
                                >
                                  {expense.status}
                                </span>
                              )}
                              {expense.paymentMode && (
                                <span className="inline-flex w-fit text-xs px-2 py-0.5 bg-input border border-border rounded text-secondary font-normal">
                                  {expense.paymentMode}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-secondary md:max-w-xs">
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="truncate">{displayValue(expense.notes)}</p>
                          {(expense.vendor || expense.billNumber || expense.receiptUrl) && (
                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              {expense.vendor && (
                                <span className="text-secondary font-medium">
                                  {t('finance.admin_finance_expenses_table.vendorLabel', { vendor: expense.vendor })}
                                </span>
                              )}
                              {expense.billNumber && (
                                <span className="text-secondary">
                                  {t('finance.admin_finance_expenses_table.refLabel', { ref: expense.billNumber })}
                                </span>
                              )}
                              {expense.receiptUrl && isSafeReceiptUrl(expense.receiptUrl) && (
                                <a
                                  href={expense.receiptUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary-text underline text-xs font-medium hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                                >
                                  {t('finance.admin_finance_expenses_table.receiptLink')}
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-secondary">{displayValue(expense.recordedBy)}</td>
                      <td className="px-4 py-3 text-end whitespace-nowrap">
                        {expense.status && ['DRAFT', 'PENDING'].includes(expense.status.toUpperCase()) ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === expense.id}
                              onClick={() => void handleExpenseDecision(expense.id, 'approve')}
                              data-testid={`expense-approve-${expense.id}`}
                              aria-label="Approve expense"
                              className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-success px-3 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                            >
                              {busyId === expense.id ? <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={16} strokeWidth={2} aria-hidden="true" />}
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busyId === expense.id}
                              onClick={() => void handleExpenseDecision(expense.id, 'reject')}
                              data-testid={`expense-reject-${expense.id}`}
                              aria-label="Reject expense"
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border bg-floating">
          <AdminNavigationLayoutPagination
            currentPage={expensePage}
            totalPages={Math.max(1, Math.ceil(totalExpenses / FINANCE_EXPENSE_ITEMS_PER_PAGE))}
            onPageChange={setExpensePage}
            totalItems={totalExpenses}
            itemsPerPage={FINANCE_EXPENSE_ITEMS_PER_PAGE}
          />
        </div>
      </div>
    </div>
  );
}
