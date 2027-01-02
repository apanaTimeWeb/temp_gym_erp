"use client";
// RESPONSIBILITY: Renders the Admin Finance payroll list from the server-backed query, keeping sort and pagination URL-backed.
// DATA FLOW: feature data/state and user input → AdminFinancePayrollManagementPayrollTable → accessible UI/events routed to owning hooks

import Link from 'next/link';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { CopyButton } from '@/components/ui/CopyButton';
import AdminFinancePayrollManagementEmptyState from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/empty_state/AdminFinancePayrollManagementEmptyState';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/AdminFinancePayrollManagementPagination';
import AdminFinancePayrollManagementPayrollSortIndicator from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/payroll_table/AdminFinancePayrollManagementPayrollSortIndicator';
import { ADMIN_FINANCE_PAYROLL_ROUTES } from '@/app/frontend_admin/admin_finance/finance_payroll_management/config/admin_finance_payroll_management.url_config';
import {
  ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE,
  ADMIN_FINANCE_PAYROLL_MANAGEMENT_ITEMS_PER_PAGE,
  ADMIN_FINANCE_PAYROLL_MANAGEMENT_TABLE_HEADER_LABEL_KEYS,
  ADMIN_FINANCE_PAYROLL_MANAGEMENT_TABLE_HEADERS,
  PAYROLL_STATUS,
  PAYROLL_STATUS_LABEL_KEYS,
} from '@/app/frontend_admin/admin_finance/finance_payroll_management/constants/AdminFinancePayrollManagementConstants';
import { useAdminFinancePayrollManagementViewModel } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementViewModel';
import type { AdminFinancePayrollManagementPayrollSortKey } from '@/app/frontend_admin/admin_finance/finance_payroll_management/types/AdminFinancePayrollManagementTypes';
import { displayValue } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementDisplayValue';
import { AdminFinancePayrollManagementFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementFormatCurrency';
import { formatDate } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementFormatters';

const TABLE_COLUMN_COUNT = 9;

const PAYROLL_SORT_KEYS: Partial<Record<string, AdminFinancePayrollManagementPayrollSortKey>> = {
  Staff: 'staffName',
  Month: 'month',
  'Net Payable': 'amount',
  'Paid Amount': 'paidAmount',
  Pending: 'pendingAmount',
  Status: 'status',
  'Paid On': 'paidAt',
};

const NUMERIC_HEADERS = new Set(['Base Salary', 'Net Payable', 'Paid Amount', 'Pending']);

export default function AdminFinancePayrollManagementPayrollTable() {
  const locale = useLocale();
  const t = useTranslations();

  const {
    payrolls,
    currentPage,
    setCurrentPage,
    setPaymentModal,
    setReverseModal,
    setShowPayrollModal,
    payrollStatus,
    payrollError,
    retryPayroll,
    totalPayrolls,
    staff,
    payrollSortKey,
    payrollSortDir,
    setPayrollSort,
  } = useAdminFinancePayrollManagementViewModel();

  const handleSort = (key: AdminFinancePayrollManagementPayrollSortKey) =>
    setPayrollSort(key, payrollSortKey === key && payrollSortDir === 'asc' ? 'desc' : 'asc');

  const renderHeader = (header: string) => {
    const key = PAYROLL_SORT_KEYS[header];
    const label = t(ADMIN_FINANCE_PAYROLL_MANAGEMENT_TABLE_HEADER_LABEL_KEYS[header] ?? header);
    if (!key) return <span>{label}</span>;
    return (
      <button
        type="button"
        onClick={() => handleSort(key)}
        className="inline-flex min-h-11 min-w-11 items-center gap-1.5 text-start hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded motion-safe:active:scale-95"
        aria-label={t('admin_hr_payroll_table.auto_sortBy', { header: label })}
        data-testid="admin_hr-admin_hr-payroll-table-click"
      >
        {label}
        <AdminFinancePayrollManagementPayrollSortIndicator active={payrollSortKey === key} direction={payrollSortDir} />
      </button>
    );
  };

  const renderTableHeader = () => (
    <thead className="sticky top-0 z-10 bg-floating text-secondary">
      <tr className="border-b border-border">
        {ADMIN_FINANCE_PAYROLL_MANAGEMENT_TABLE_HEADERS.map((header, idx) => (
          <th
            key={header}
            scope="col"
            aria-sort={PAYROLL_SORT_KEYS[header] && payrollSortKey === PAYROLL_SORT_KEYS[header] ? (payrollSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
            className={`text-xs font-semibold uppercase tracking-wider px-4 py-3 whitespace-nowrap ${
              idx === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border text-start' : NUMERIC_HEADERS.has(header) ? 'text-end' : 'text-start'
            }`}
          >
            {renderHeader(header)}
          </th>
        ))}
        <th scope="col" className="text-end text-xs font-semibold uppercase tracking-wider px-4 py-3 whitespace-nowrap">
          {t('hr.admin_hr_payroll_table.text_c3cd636a58')}
        </th>
      </tr>
    </thead>
  );

  if (payrollStatus === 'pending') {
    return (
      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div className="md:max-h-160 md:overflow-auto">
          <table className="w-full md:min-w-220 border-collapse">
            {renderTableHeader()}
            <tbody className="divide-y divide-border">
              {['payroll-skeleton-1', 'payroll-skeleton-2', 'payroll-skeleton-3', 'payroll-skeleton-4', 'payroll-skeleton-5'].map((key) => (
                <tr key={key} className="motion-safe:animate-pulse motion-safe:duration-base bg-card">
                  {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((cell, cIdx) => (
                    <td key={`${key}-${cell}`} className={`px-4 py-4 ${cIdx === 0 ? 'max-md:static sticky start-0 bg-card md:border-e md:border-border' : ''}`}>
                      <div className="h-4 bg-skeleton-base rounded w-24" />
                    </td>
                  ))}
                  <td className="px-4 py-4"><div className="h-8 bg-skeleton-base rounded w-24 ms-auto" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (payrollStatus === 'error') {
    return (
      <div className="rounded-2xl border border-danger bg-danger-bg p-4 text-sm text-danger-text shadow-card" role="alert" data-testid="admin_hr-adminhrpayrolltable-error">
        <p>{t('hr.AdminAuditRepair.payrollFailed')}</p>
        {payrollError && <p className="mt-1 break-words">{payrollError}</p>}
        <button
          type="button"
          onClick={() => void retryPayroll()}
          className="mt-2 min-h-11 min-w-11 rounded-lg px-3 font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="hr-management-hr-management-payroll-table-retry-payroll"
        >
          {t('hr.AdminAuditRepair.retryPayroll')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowPayrollModal(true)}
          className="min-h-11 min-w-11 flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-xl text-sm font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base"
          data-testid="admin_hr-admin_hr-payroll-table-click-2"
        >
          {t('hr.admin_hr_payroll_table.text_3a5a144258')}
        </button>
      </div>
      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div className="md:max-h-160 md:overflow-auto">
          <table data-admin-responsive-table className="w-full md:min-w-220 text-start border-collapse max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
            {renderTableHeader()}
            <tbody className="divide-y divide-border">
              {payrolls.map((payroll, __testIdIndex45) => {
                const salary = staff.find((member) => member.id === payroll.staffId)?.salary ?? 0;
                const rowCurrency = payroll.currency ?? ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE;
                return (
                  <tr key={payroll.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast group">
                    <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border px-4 py-3">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex min-w-0 items-center gap-1.5">
                          {payroll.staff?.name ? (
                            <Link
                              href={`${ADMIN_FINANCE_PAYROLL_ROUTES.staffDirectory}?search=${encodeURIComponent(payroll.staff.name)}`}
                              className="text-sm font-medium text-text-primary hover:underline motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                              title={t('hr.admin_hr_payroll_table.viewStaffProfile')}
                            >
                              {payroll.staff.name}
                            </Link>
                          ) : (
                            <p className="text-sm font-medium text-text-primary">{t('admin_hr_payroll_table.auto_staffFallback', { id: payroll.staffId })}</p>
                          )}
                          {payroll.staff?.name && <CopyButton text={payroll.staff.name} label={payroll.staff.name} />}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-secondary">{displayValue(payroll.staff?.role)}</span>
                          {payroll.staff?.name && (
                            <Link
                              href={`${ADMIN_FINANCE_PAYROLL_ROUTES.staffLedger}?search=${encodeURIComponent(payroll.staff.name)}`}
                              className="text-xs text-primary-text hover:underline font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                              title={t('hr.admin_hr_payroll_table.viewLedger')}
                            >
                              {t('hr.admin_hr_payroll_table.ledgerLabel')}
                            </Link>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-text-primary whitespace-nowrap tabular-nums">{payroll.month}</td>
                    <td className="px-4 py-3 text-sm font-medium text-start md:text-end tabular-nums whitespace-nowrap">
                      {AdminFinancePayrollManagementFormatCurrency(salary, rowCurrency, locale)}
                    </td>
                    <td className="px-4 py-3 text-sm font-bold text-text-primary text-start md:text-end tabular-nums whitespace-nowrap">
                      {AdminFinancePayrollManagementFormatCurrency(payroll.amount || 0, rowCurrency, locale)}
                    </td>
                    <td className="px-4 py-3 text-sm font-bold text-success-text text-start md:text-end tabular-nums whitespace-nowrap">
                      {AdminFinancePayrollManagementFormatCurrency(payroll.paidAmount || 0, rowCurrency, locale)}
                    </td>
                    <td className="px-4 py-3 text-sm font-bold text-danger-text text-start md:text-end tabular-nums whitespace-nowrap">
                      {AdminFinancePayrollManagementFormatCurrency(payroll.pendingAmount || 0, rowCurrency, locale)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex w-fit px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                          payroll.status.toLowerCase() === PAYROLL_STATUS.PAID.toLowerCase()
                            ? 'bg-success-bg text-success-text'
                            : 'bg-warning-bg text-warning-text'
                        }`}
                        data-testid={`admin_hr-adminhrpayrolltable-status-1-map45-${__testIdIndex45}-1`}
                      >
                        {PAYROLL_STATUS_LABEL_KEYS[payroll.status.toUpperCase()]
                          ? t(PAYROLL_STATUS_LABEL_KEYS[payroll.status.toUpperCase()] as string)
                          : payroll.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-secondary whitespace-nowrap tabular-nums">
                      {payroll.paidAt ? formatDate(payroll.paidAt, locale) : displayValue(null)}
                    </td>
                    <td className="px-4 py-3 text-start md:text-end">
                      <div className="flex justify-start md:justify-end gap-1.5 whitespace-nowrap">
                        {payroll.status.toLowerCase() !== PAYROLL_STATUS.PAID.toLowerCase() && (
                          <button
                            type="button"
                            onClick={() =>
                              setPaymentModal({
                                payrollId: payroll.id,
                                staffName: payroll.staff?.name || t('admin_hr_payroll_table.auto_staffFallback', { id: payroll.staffId }),
                                pendingAmount: payroll.pendingAmount,
                                currency: rowCurrency,
                              })
                            }
                            className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-on-primary bg-primary rounded-xl hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 motion-safe:transition-all motion-safe:duration-base"
                            aria-label={t('admin_hr_payroll_table.auto_payStaff', { name: payroll.staff?.name ?? payroll.staffId })}
                            data-testid={`admin_hr-admin_hr-payroll-table-click-3-map45-${__testIdIndex45}-2`}
                          >
                            <CheckCircle2 size={15} strokeWidth={2} aria-hidden="true" />
                            {t('hr.admin_hr_payroll_table.text_80c37573af')}
                          </button>
                        )}
                        {payroll.paidAmount > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setReverseModal({
                                payrollId: payroll.id,
                                staffName: payroll.staff?.name || t('admin_hr_payroll_table.auto_staffFallback', { id: payroll.staffId }),
                                paidAmount: payroll.paidAmount,
                                currency: rowCurrency,
                              })
                            }
                            className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-danger-text bg-danger-bg border border-danger rounded-xl hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95"
                            aria-label={t('hr.admin_hr_reverse_modal.reverseAria', { name: payroll.staff?.name ?? payroll.staffId })}
                            data-testid={`admin_hr-payroll-table-reverse-${__testIdIndex45}`}
                          >
                            <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
                            {t('hr.admin_hr_reverse_modal.action')}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {payrolls.length === 0 && (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT}>
                    <AdminFinancePayrollManagementEmptyState
                      title={t('hr.admin_hr_payroll_table.text_83248dc119')}
                      description={t('hr.admin_hr_payroll_table.auto_05f817cba7')}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border p-4 bg-floating">
          <AdminNavigationLayoutPagination
            currentPage={currentPage}
            totalPages={Math.max(1, Math.ceil(totalPayrolls / ADMIN_FINANCE_PAYROLL_MANAGEMENT_ITEMS_PER_PAGE))}
            totalItems={totalPayrolls}
            itemsPerPage={ADMIN_FINANCE_PAYROLL_MANAGEMENT_ITEMS_PER_PAGE}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>
    </div>
  );
}
