// RESPONSIBILITY: Renders ManagerPayrollAndLedgerDueTable's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { Controller } from 'react-hook-form';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureFromManagerMinorUnits';

import { HR_PAYMENT_MODE_OPTIONS } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/constants/manager_staff_payroll_and_attendance_shared.constants';
import { useManagerStaffPayrollAndAttendanceDueForm } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/hooks/useManagerStaffPayrollAndAttendanceDueForm';
import { ManagerStaffPayrollAndAttendanceFormatCurrency } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerStaffPayrollAndAttendanceFormatters';


/** @description Renders the ManagerPayrollAndLedgerDueTable component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (4 documented module/import dependencies).. @edge-case Preserves error state. */
export default function ManagerPayrollAndLedgerDueTable() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const locale = useLocale();

  const { form, selectedStaff, staffWithDues, staffOptions, handleStaffChange, submit, handleClose } = useManagerStaffPayrollAndAttendanceDueForm();
  const totalDue = staffWithDues.reduce((sum, member) => sum + (member.currentDue || 0), 0);
  return (
    <div className="max-w-4xl space-y-6">
      {staffWithDues.length > 0 && (
        <div data-testid="manager_hr-manager-hr-due-table-status" className="bg-warning-bg border border-warning rounded-xl p-4 flex gap-3 items-start">
          <AlertCircle size={18} strokeWidth={2} aria-hidden="true" className="text-warning-text mt-0.5 shrink-0" />
          <div>
            <h4 className="font-semibold text-warning-text text-sm">{t('COPY_OUTSTANDING_DUES')}</h4>
            <p className="text-sm text-text-secondary mt-1">
              {t('COPY_YOU_HAVE')}{staffWithDues.length}{t('COPY_STAFF_MEMBERS_PENDING_SALARY_DUES_TOTAL_OUTSTANDING')}
              <strong className="ms-1 text-text-primary">{ManagerStaffPayrollAndAttendanceFormatCurrency(totalDue, ManagerEnvConfig.currencyCode, locale)}</strong>
            </p>
          </div>
        </div>
      )}
      <div className="bg-card p-6 rounded-xl border border-border">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-text-primary">{t('COPY_PAY_OUTSTANDING_DUE')}</h2>
          <button
            data-testid="manager_hr-manager-hr-due-table-close"
            type="button"
            disabled={form.formState.isSubmitting}
            aria-label={t('COPY_CLEAR_DUE_PAYMENT_FORM')}
            onClick={handleClose}
            className="min-h-11 px-3 text-text-secondary rounded-lg hover:bg-surface-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
          >
            {t('COPY_RESET_1')}
          </button>
        </div>
        <form noValidate data-testid="manager_hr-managerhrduetable-form-1" onSubmit={submit} className="space-y-5">
          {form.formState.errors.root?.message && (
            <div role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
              {form.formState.errors.root.message}
            </div>
          )}
          <div>
            <label htmlFor="manager-managerhrduetable-field-1" className="block text-sm font-medium mb-1 text-text-primary">{t('COPY_STAFF_MEMBER_1')}</label>
            <Controller
              name="staffId"
              control={form.control}
              render={({ field }) => (
                <ManagerSearchableDropdown
                  id="manager-managerhrduetable-field-1"
                  ariaLabel={t('COPY_STAFF_MEMBER_1')}
                  ariaInvalid={Boolean(form.formState.errors.staffId)}
                  ariaDescribedBy={form.formState.errors.staffId ? 'managerhrduetable-staffId-error' : undefined}
                  dataTestId="manager_hr-managerhrduetable-managersearchabledropdown-1"
                  options={staffOptions}
                  value={String(field.value ?? '')}
                  onChange={(value) => { field.onChange(value); handleStaffChange(value); }}
                  placeholder={t('COPY_SELECT_STAFF_2')}
                  data-testid="manager_hr-managerhrduetable-searchable-dropdown-1"
                />
              )}
            />
            {form.formState.errors.staffId && <p id="managerhrduetable-staffId-error" role="alert" className="text-xs text-danger-text mt-1">{form.formState.errors.staffId.message}</p>}
          </div>
          {selectedStaff && (
            <div className="p-4 bg-primary-subtle rounded-lg border border-border text-sm">
              <p><strong>{t('COPY_CURRENT_DUE_AMOUNT')}</strong> {ManagerStaffPayrollAndAttendanceFormatCurrency(selectedStaff.currentDue || 0, ManagerEnvConfig.currencyCode, locale)}</p>
              <p className="text-text-secondary text-xs mt-1">{t('COPY_UNPAID_PORTION_PAST_PAYROLLS')}</p>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="manager-hr-due-amount" className="block text-sm font-medium mb-1 text-text-primary">{t('COPY_AMOUNT_PAY')}</label>
              <input
                data-testid="manager_hr-manager-hr-due-table-manager-hr-due-amount"
                id="manager-hr-due-amount"
                type="number"
                min="1"
                step="0.01"
                max={selectedStaff?.currentDue ? ManagerInfrastructureFromManagerMinorUnits(selectedStaff.currentDue) : undefined}
                {...form.register('amount', { valueAsNumber: true })}
                className="min-h-11 w-full px-3 py-2 border border-border-input rounded-lg text-sm bg-card text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                aria-invalid={form.formState.errors.amount ? 'true' : undefined}
                aria-describedby={form.formState.errors.amount ? 'managerhrduetable-amount-error' : undefined}
              />
              {form.formState.errors.amount && <p id="managerhrduetable-amount-error" role="alert" className="text-xs text-danger-text mt-1">{form.formState.errors.amount.message}</p>}
            </div>
            <div>
              <label htmlFor="manager-managerhrduetable-field-2" className="block text-sm font-medium mb-1 text-text-primary">{t('COPY_PAYMENT_MODE_1')}</label>
              <select
                id="manager-managerhrduetable-field-2"
                data-testid="manager_hr-manager-hr-due-table-select-option"
                {...form.register('paymentMode')}
                className="min-h-11 w-full px-3 py-2 border border-border-input rounded-lg text-sm bg-card text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              >
                {HR_PAYMENT_MODE_OPTIONS.map((option) => <option key={option.value} value={option.value} data-testid="manager_hr-managerhrduetable-interactive">{t(option.labelKey)}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="manager-hr-due-notes" className="block text-sm font-medium mb-1 text-text-primary">{t('COPY_NOTES_2')}</label>
            <textarea
              data-testid="manager_hr-manager-hr-due-table-manager-hr-due-notes"
              id="manager-hr-due-notes"
              maxLength={500}
              {...form.register('notes')}
              className="w-full px-3 py-2 border border-border-input rounded-lg text-sm bg-card text-text-primary min-h-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              placeholder={t('COPY_ADD_PAYMENT_NOTES_1')}
            />
          </div>
          <div className="flex justify-end pt-4">
            <button
              data-testid="manager_hr-manager-hr-due-table-button-submit"
              type="submit"
              aria-busy={form.formState.isSubmitting}
              disabled={form.formState.isSubmitting}
              className="min-h-11 min-w-36 inline-flex items-center justify-center gap-2 px-6 py-2 bg-primary text-on-primary rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer hover:bg-primary-hover motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
            >
              {form.formState.isSubmitting && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{form.formState.isSubmitting ? t('COPY_PROCESSING') : t('COPY_PAY_DUE')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export const ManagerStaffPayrollAndAttendanceDueTable = ManagerPayrollAndLedgerDueTable;

