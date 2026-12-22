// RESPONSIBILITY: Renders/orchestrates SuperadminBillingInvoicesTable within its owning Superadmin feature module; no direct backend implementation.
'use client';
/**
 * RESPONSIBILITY: React component SuperadminBillingInvoicesTable owned by the superadmin_billing_invoices feature boundary.
 * INTENT: Keep this file’s presentation, logic, and state responsibility isolated from unrelated business modules.
 * STATE DEPENDENCIES: useState
 * MODULE DEPENDENCIES: @/lib/formatters, react, next-intl, @/components/ui/Pagination, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_empty_state/SuperadminBillingInvoicesManagementEmptyState, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_table/SuperadminBillingInvoicesManagementTableRow, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management_table.types
 * EDGE CASES: Preserve implemented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 * REPAIR CONSTRAINT: Cross-feature business dependencies require explicit documentation; do not move business logic into global UI infrastructure.
 */
// RESPONSIBILITY: Renders the SuperadminBillingInvoicesTable component.

import { useId } from 'react';
import { useLocale, useTranslations } from 'next-intl';

import Pagination from '@/components/ui/Pagination';

import SuperadminBillingInvoicesEmptyState from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_empty_state/SuperadminBillingInvoicesManagementEmptyState';
import SuperadminBillingInvoicesManagementMobileCardList from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_table/SuperadminBillingInvoicesManagementMobileCardList';
import SuperadminBillingInvoicesTableRow from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_table/SuperadminBillingInvoicesManagementTableRow';
import { SUPERADMIN_INVOICES_DEFAULT_PAGE_SIZE, SUPERADMIN_INVOICES_PAGE_SIZE_OPTIONS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/constants/superadmin_billing_invoices_management.constants';

import type { SuperadminBillingInvoicesTableProps } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management_table.types';

// Rule 68: TABLE_COLUMN_COUNT must match <th> count AND colSpan on empty state
// Columns: Invoice ID | Gym | Tax ID | Plan | Type | Amount | Status | Date | Actions = 9
const TABLE_COLUMN_COUNT = 9;

/**
 * @description Owns the SuperadminBillingInvoicesTable responsibility within the superadmin_role feature boundary.
 * @dependencies Delegates domain behavior to the feature-local dependencies imported by this file.
 * @state Keeps server state in TanStack Query and module UI state in the owning feature state layer where applicable.
 * @edge-cases Preserves documented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 */
export default function SuperadminBillingInvoicesManagementTable({
  invoices,
  onLogPaymentClick,
  currentPage,
  totalPages,
  onPageChange,
  total,
  pageSize = SUPERADMIN_INVOICES_DEFAULT_PAGE_SIZE,
  onPageSizeChange,
}: SuperadminBillingInvoicesTableProps) {
  const t = useTranslations('superadmin_billing_invoices');
  const locale = useLocale();
  const pageSizeSelectId = useId();

  // Pagination calculation: "Showing X–Y of N"
  const effectiveTotal = total ?? invoices.length;
  const startRow = effectiveTotal === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRow = Math.min(currentPage * pageSize, effectiveTotal);
  const formatCount = (value: number) => new Intl.NumberFormat(locale).format(value);

  return (
    <div className="flex flex-col min-h-96">
      <div className="block md:hidden">
        <SuperadminBillingInvoicesManagementMobileCardList
          invoices={invoices}
          onLogPaymentClick={onLogPaymentClick}
        />
      </div>
      {/* Scrollable Viewport with Sticky Start Columns */}
      <div className="hidden md:block overflow-x-auto flex-1">
        <table className="w-full text-start border-collapse min-w-full">
          <caption className="sr-only">{t('ui.table_caption')}</caption>
          <thead className="sticky top-0 z-10 bg-surface-zebra border-b border-border shadow-card">
            <tr className="border-b border-border text-sm">
              {/* 1. Frozen Sticky Invoice ID (Sticky Start-0) */}
              <th scope="col" className="sticky start-0 z-10 px-4 py-3.5 text-start font-bold text-text-secondary text-xs uppercase tracking-wider bg-surface-zebra border-b border-e border-border">
                {t('ui.invoice_id_9c5c7edf')}
              </th>

              {/* 3. Gym */}
              <th scope="col" className="p-4 font-semibold text-text-secondary text-xs uppercase tracking-wider">{t('ui.gym_3372bcee')}</th>

              {/* 4. Tax ID */}
              <th scope="col" className="p-4 font-semibold text-text-secondary text-xs uppercase tracking-wider">{t('ui.tax_id_5616e5b0')}</th>

              {/* 5. Plan */}
              <th scope="col" className="p-4 font-semibold text-text-secondary text-xs uppercase tracking-wider">{t('ui.plan_0b6cbdf7')}</th>

              {/* 6. Type */}
              <th scope="col" className="p-4 font-semibold text-text-secondary text-xs uppercase tracking-wider">{t('ui.type_a1fa2777')}</th>

              {/* 7. Amount */}
              <th scope="col" className="p-4 font-semibold text-text-secondary text-xs uppercase tracking-wider">{t('ui.amount_b2f40690')}</th>

              {/* 8. Status */}
              <th scope="col" className="p-4 font-semibold text-text-secondary text-xs uppercase tracking-wider">{t('ui.status_ec53a8c4')}</th>

              {/* 9. Date */}
              <th scope="col" className="p-4 font-semibold text-text-secondary text-xs uppercase tracking-wider">{t('ui.date_44749712')}</th>

              {/* 10. Actions (Right-aligned) */}
              <th scope="col" className="p-4 font-semibold text-text-secondary text-xs uppercase tracking-wider text-end">{t('ui.actions_06df3300')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={TABLE_COLUMN_COUNT}>
                  <SuperadminBillingInvoicesEmptyState onLogPaymentClick={onLogPaymentClick} />
                </td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <SuperadminBillingInvoicesTableRow
                  key={inv.id}
                  invoice={inv}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* In-Card Bottom-Pinned Pagination Bar */}
      <div className="border-t border-border px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-card">
        <p className="text-xs text-text-secondary" aria-live="polite">
          {t('ui.pagination_summary', {
            start: formatCount(startRow),
            end: formatCount(endRow),
            total: formatCount(effectiveTotal),
          })}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {onPageSizeChange && (
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <label htmlFor={pageSizeSelectId} className="font-medium">{t('ui.rows_per_page')}</label>
              <select
                id={pageSizeSelectId}
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="min-h-11 rounded-lg border border-border-input bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                data-testid="superadmin_billing_invoices-table-page-size-select"
              >
                {SUPERADMIN_INVOICES_PAGE_SIZE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          )}

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={onPageChange}
            data-testid="superadmin_billing_invoices-superadmin-invoices-table-superadmin-invoices-table-pagination"
          />
        </div>
      </div>
    </div>
  );
}
