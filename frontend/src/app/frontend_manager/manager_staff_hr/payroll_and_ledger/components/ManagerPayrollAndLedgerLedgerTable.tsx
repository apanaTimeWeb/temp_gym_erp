// RESPONSIBILITY: Renders ManagerPayrollAndLedgerLedgerTable's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';

import { useState } from 'react';

import { useTranslations, useLocale } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { getManagerPayrollAndLedgerErrorMessage } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerPayrollAndLedgerErrorMessage';

import ManagerPayrollAndLedgerLedgerEmptyState from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/components/ManagerPayrollAndLedgerLedgerEmptyState';
import { useManagerStaffPayrollAndAttendanceLedgerQuery } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/hooks/useManagerStaffPayrollAndAttendanceLedgerQuery';
import { useManagerStaffPayrollAndAttendanceLogic } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/hooks/useManagerStaffPayrollAndAttendanceLogic';
import { ManagerStaffPayrollAndAttendanceDisplayValue, ManagerStaffPayrollAndAttendanceFormatCurrency, ManagerStaffPayrollAndAttendanceFormatDate } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerStaffPayrollAndAttendanceFormatters';


/**
 * @description Renders/orchestrates the ManagerStaffPayrollAndAttendanceLedgerTable user interface for the hr module without owning sibling business logic.
 * @dependencies @/app/frontend_manager/manager_staff_hr/manager_hr_utils/ManagerStaffPayrollAndAttendanceFormatters; @/app/frontend_manager/manager_staff_hr/manager_hr_components/manager_hr_ledger_empty_state/ManagerStaffPayrollAndAttendanceLedgerEmptyState; @/app/frontend_manager/manager_staff_hr/manager_hr_hooks/useManagerStaffPayrollAndAttendanceLedgerQuery; @/app/frontend_manager/manager_staff_hr/manager_hr_hooks/useManagerStaffPayrollAndAttendanceLogic; @/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
const HR_LEDGER_COLUMN_COUNT = 6;

function getLedgerTypeBadgeClass(type: string): string {
  if (type.includes('Advance')) return 'bg-danger text-on-danger';
  if (type.includes('Salary Generated')) return 'bg-info text-on-info';
  if (type.includes('Due')) return 'bg-warning text-on-warning';
  return 'bg-success text-on-success';
}

/** @description Renders the ManagerPayrollAndLedgerLedgerTable component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (7 documented module/import dependencies).. @edge-case Preserves loading state, empty state, error state. */
export default function ManagerPayrollAndLedgerLedgerTable() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const locale = useLocale();

  const { staff } = useManagerStaffPayrollAndAttendanceLogic();
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const effectiveStaffId = selectedStaffId || staff[0]?.id || '';
  const { data: ledgerResponse, isPending: loading, isFetching, isError, error, refetch } = useManagerStaffPayrollAndAttendanceLedgerQuery(effectiveStaffId);
  const ledger = ledgerResponse?.data?.ledger ?? [];

  const selectedStaff = staff.find(s => String(s.id) === String(effectiveStaffId));

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-end">
        <div>
          <h2 className="text-lg font-bold text-text-primary">{t("COPY_STAFF_LEDGER")}</h2>
          <p className="text-sm text-text-secondary">{t("COPY_VIEW_DETAILED_TRANSACTION_HISTORY_STAFF_MEMBERS")}</p>
        </div>
        <div className="w-full sm:w-64">
          <span className="block text-xs text-text-secondary mb-1">{t("COPY_SELECT_STAFF_MEMBER")}</span>
          <ManagerSearchableDropdown ariaLabel={t("COPY_SELECT_STAFF_MEMBER")} dataTestId="manager_hr-managerhrledgertable-managersearchabledropdown-1"
            value={effectiveStaffId}
            onChange={(value) => setSelectedStaffId(String(value))}
            options={staff.map((member) => ({ value: member.id, label: `${member.name} (${member.role})` }))}
            placeholder={t("COPY_SELECT_STAFF_5")}
           data-testid="manager_hr-managerhrledgertable-searchable-dropdown-1"/>
        </div>
      </div>

      {selectedStaff && (
        <div className="grid grid-cols-1 gap-4 mb-4 sm:grid-cols-3">
          <div className="bg-card p-4 rounded-2xl border border-border shadow-card">
            <p className="text-xs text-text-secondary uppercase">{t('COPY_BASE_SALARY_2')}</p>
            <p className="text-xl font-extrabold tabular-nums text-text-primary">{ManagerStaffPayrollAndAttendanceFormatCurrency(selectedStaff.salary || 0, ManagerEnvConfig.currencyCode, locale)}{t('COPY_MO')}</p>
          </div>
          <div className="bg-card p-4 rounded-2xl border border-border shadow-card">
            <p className="text-xs text-text-secondary uppercase">{t('COPY_ADVANCE_BALANCE_2')}</p>
            <p className="text-xl font-extrabold tabular-nums text-danger-text">{ManagerStaffPayrollAndAttendanceFormatCurrency(selectedStaff.advanceSalary || 0, ManagerEnvConfig.currencyCode, locale)}</p>
          </div>
          <div className="bg-card p-4 rounded-2xl border border-border shadow-card">
            <p className="text-xs text-text-secondary uppercase">{t('COPY_DUE_AMOUNT')}</p>
            <p className="text-xl font-extrabold tabular-nums text-warning-text">{ManagerStaffPayrollAndAttendanceFormatCurrency(selectedStaff.currentDue || 0, ManagerEnvConfig.currencyCode, locale)}</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border overflow-hidden bg-card shadow-card">
        <div role="region" tabIndex={0} aria-label={t('PAYROLL_LEDGER_ARIA_LEDGER_TABLE')} className="max-h-160 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
          <ManagerInfrastructureResponsiveTable labels={[t('COPY_DATE_1'), t('COPY_TRANSACTION_TYPE'), t('COPY_NOTES_1'), t('COPY_CREDIT'), t('COPY_DEBIT'), t('COPY_BALANCE')]}>
            <table className="w-full text-start border-collapse">
              <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border text-sm">
                <tr>
                  <th className="sticky start-0 z-10 bg-surface-highlight border-e border-border p-4 font-medium text-text-secondary whitespace-nowrap">{t('COPY_DATE_1')}</th>
                  <th className="p-4 font-medium text-text-secondary whitespace-nowrap">{t('COPY_TRANSACTION_TYPE')}</th>
                  <th className="p-4 font-medium text-text-secondary">{t('COPY_NOTES_1')}</th>
                  <th className="p-4 font-medium text-text-secondary text-end">{t('COPY_CREDIT')}</th>
                  <th className="p-4 font-medium text-text-secondary text-end">{t('COPY_DEBIT')}</th>
                  <th className="p-4 font-medium text-text-secondary text-end bg-primary-subtle">{t('COPY_BALANCE')}</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-border">
                {loading && (
                  [1, 2, 3, 4, 5].map((skeletonRow) => (
                    <tr key={`ledger-loading-row-${skeletonRow}`} className="motion-safe:animate-pulse">
                      {Array.from({ length: HR_LEDGER_COLUMN_COUNT }, (_, cellIndex) => (
                        <td key={`ledger-loading-row-${skeletonRow}-cell-${cellIndex + 1}`} className="p-4"><div className="h-4 w-full max-w-32 rounded bg-input" /></td>
                      ))}
                    </tr>
                  ))
                )}
                {!loading && isError && (
                  <tr>
                    <td colSpan={HR_LEDGER_COLUMN_COUNT} className="p-10 text-center space-y-3">
                      <p role="alert" className="text-danger-text font-medium">{getManagerPayrollAndLedgerErrorMessage(error, t('TEXT_GENERIC_ERROR'))}</p>
                      <button
                        type="button"
                        disabled={isFetching}
                        onClick={() => { void refetch(); }}
                        className="min-h-11 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        {t('COPY_TRY_AGAIN')}
                      </button>
                    </td>
                  </tr>
                )}
                {!loading && !isError && ledger.length === 0 && (
                  <tr><td colSpan={HR_LEDGER_COLUMN_COUNT} className="p-0"><ManagerPayrollAndLedgerLedgerEmptyState /></td></tr>
                )}
                {!loading && !isError && ledger.map(l => (
                  <tr key={l.id} className="hover:bg-surface-hover motion-safe:transition-colors group">
                    <td className="sticky start-0 z-10 bg-card border-e border-border p-4 text-text-primary whitespace-nowrap group-hover:bg-surface-hover motion-safe:transition-colors">
                      <div className="flex items-center gap-2">
                        <span>{ManagerStaffPayrollAndAttendanceFormatDate(l.date, locale)}</span>
                        <CopyButton value={ManagerStaffPayrollAndAttendanceFormatDate(l.date, locale)} />
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getLedgerTypeBadgeClass(l.type)}`} data-testid="manager_hr-managerhrledgertable-status-badge-1">
                        {l.type}
                      </span>
                    </td>
                    <td className="p-4 text-text-secondary max-w-50 truncate" title={ManagerStaffPayrollAndAttendanceDisplayValue(l.notes)}>{ManagerStaffPayrollAndAttendanceDisplayValue(l.notes)}</td>
                    <td className="p-4 text-end tabular-nums text-success-text font-medium">{l.credit > 0 ? `+${ManagerStaffPayrollAndAttendanceFormatCurrency(l.credit, ManagerEnvConfig.currencyCode, locale)}` : '—'}</td>
                    <td className="p-4 text-end tabular-nums text-danger-text font-medium">{l.debit > 0 ? `-${ManagerStaffPayrollAndAttendanceFormatCurrency(l.debit, ManagerEnvConfig.currencyCode, locale)}` : '—'}</td>
                    <td className="p-4 text-end tabular-nums font-bold text-primary-text bg-primary-subtle">{ManagerStaffPayrollAndAttendanceFormatCurrency(l.balance, ManagerEnvConfig.currencyCode, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ManagerInfrastructureResponsiveTable>
        </div>
      </div>
    </div>
  );
}

export const ManagerStaffPayrollAndAttendanceLedgerTable = ManagerPayrollAndLedgerLedgerTable;

