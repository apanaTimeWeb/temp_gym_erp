// RESPONSIBILITY: Renders ManagerPayrollAndLedgerAdvanceTable's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { Loader2 } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { Controller } from 'react-hook-form';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';

import { HR_ADVANCE_PAYMENT_MODE_OPTIONS, MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_MAX_AMOUNT_MAJOR_UNITS } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/constants/manager_staff_payroll_and_attendance_shared.constants';
import { useManagerStaffPayrollAndAttendanceAdvanceForm } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/hooks/useManagerStaffPayrollAndAttendanceAdvanceForm';
import { ManagerStaffPayrollAndAttendanceFormatCurrency } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerStaffPayrollAndAttendanceFormatters';


/** @description Renders the ManagerPayrollAndLedgerAdvanceTable component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (5 documented module/import dependencies).. @edge-case Preserves error state. */
export default function ManagerPayrollAndLedgerAdvanceTable() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const locale = useLocale();

  const { form, selectedStaffId, selectedStaff, staffOptions, submit, handleClose } = useManagerStaffPayrollAndAttendanceAdvanceForm();
  return (
    <div className="max-w-2xl bg-card p-6 rounded-xl border border-border">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-text-primary">{t('COPY_GIVE_ADVANCE_PAYMENT')}</h2>
        <button
          data-testid="manager_hr-manager-hr-advance-table-close"
          type="button"
          disabled={form.formState.isSubmitting}
          aria-label={t('COPY_CLEAR_ADVANCE_PAYMENT_FORM')}
          onClick={handleClose}
          className="min-h-11 px-3 text-text-secondary rounded-lg hover:bg-surface-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
        >
          {t('COPY_RESET_2')}
        </button>
      </div>
      <form data-testid="manager_hr-managerhradvancetable-form-1" onSubmit={submit} className="space-y-5">
        {form.formState.errors.root?.message && (
          <div role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
            {form.formState.errors.root.message}
          </div>
        )}
        <div>
          <label htmlFor="manager-managerhradvancetable-field-1" className="block text-sm font-medium mb-1 text-text-primary">{t('COPY_STAFF_MEMBER_4')}</label>
          <Controller
            name="staffId"
            control={form.control}
            render={({ field }) => (
              <ManagerSearchableDropdown
                id="manager-managerhradvancetable-field-1"
                ariaLabel={t('COPY_STAFF_MEMBER_4')}
                ariaInvalid={Boolean(form.formState.errors.staffId)}
                ariaDescribedBy={form.formState.errors.staffId ? 'managerhradvancetable-staffId-error' : undefined}
                dataTestId="manager_hr-managerhradvancetable-managersearchabledropdown-1"
                options={staffOptions}
                value={String(field.value ?? '')}
                onChange={field.onChange}
                placeholder={t('COPY_SELECT_STAFF_3')}
                data-testid="manager_hr-managerhradvancetable-searchable-dropdown-1"
              />
            )}
          />
          {form.formState.errors.staffId && <p id="managerhradvancetable-staffId-error" role="alert" className="text-xs text-danger-text mt-1">{form.formState.errors.staffId.message}</p>}
        </div>
        {selectedStaff && (
          <div className="p-4 bg-primary-subtle rounded-lg border border-border text-sm">
            <p><strong>{t('COPY_CURRENT_ADVANCE_BALANCE')}</strong> {ManagerStaffPayrollAndAttendanceFormatCurrency(selectedStaff.advanceSalary || 0, ManagerEnvConfig.currencyCode, locale)}</p>
            <p className="text-text-secondary text-xs mt-1">{t('COPY_ADVANCES_AUTOMATICALLY_DEDUCTED_NEXT_PAYROLL_CALCULATION')}</p>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="manager-hr-advance-amount" className="block text-sm font-medium mb-1 text-text-primary">{t('COPY_AMOUNT')}</label>
            <input
              data-testid="manager_hr-manager-hr-advance-table-manager-hr-advance-amount"
              id="manager-hr-advance-amount"
              type="number"
              min="1"
              max={MANAGER_STAFF_PAYROLL_AND_ATTENDANCE_MAX_AMOUNT_MAJOR_UNITS}
              step="0.01"
              {...form.register('amount', { valueAsNumber: true })}
              className="min-h-11 w-full px-3 py-2 border border-border-input rounded-lg text-sm bg-card text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              aria-invalid={form.formState.errors.amount ? 'true' : undefined}
              aria-describedby={form.formState.errors.amount ? 'managerhradvancetable-amount-error' : undefined}
            />
            {form.formState.errors.amount && <p id="managerhradvancetable-amount-error" role="alert" className="text-xs text-danger-text mt-1">{form.formState.errors.amount.message}</p>}
          </div>
          <div>
            <label htmlFor="manager-managerhradvancetable-field-2" className="block text-sm font-medium mb-1 text-text-primary">{t('COPY_PAYMENT_MODE_2')}</label>
            <select
              id="manager-managerhradvancetable-field-2"
              data-testid="manager_hr-manager-hr-advance-table-select-option"
              {...form.register('paymentMode')}
              className="min-h-11 w-full px-3 py-2 border border-border-input rounded-lg text-sm bg-card text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            >
              {HR_ADVANCE_PAYMENT_MODE_OPTIONS.map((option) => <option key={option.value} value={option.value} data-testid="manager_hr-managerhradvancetable-interactive">{t(option.labelKey)}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="manager-hr-advance-notes" className="block text-sm font-medium mb-1 text-text-primary">{t('COPY_NOTES_REASON')}</label>
          <textarea
            data-testid="manager_hr-manager-hr-advance-table-manager-hr-advance-notes"
            id="manager-hr-advance-notes"
            maxLength={500}
            {...form.register('notes')}
            className="w-full px-3 py-2 border border-border-input rounded-lg text-sm bg-card text-text-primary min-h-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            placeholder={t('COPY_ADD_PAYMENT_NOTES_2')}
          />
        </div>
        <div className="flex justify-end pt-4">
          <button
            data-testid="manager_hr-manager-hr-advance-table-button-submit"
            type="submit"
            aria-busy={form.formState.isSubmitting}
            disabled={form.formState.isSubmitting || !selectedStaffId}
            className="min-h-11 min-w-36 inline-flex items-center justify-center gap-2 px-6 py-2 bg-primary text-on-primary rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer hover:bg-primary-hover motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
          >
            {form.formState.isSubmitting && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
            <span>{form.formState.isSubmitting ? t('COPY_PROCESSING') : t('COPY_GIVE_ADVANCE')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export const ManagerStaffPayrollAndAttendanceAdvanceTable = ManagerPayrollAndLedgerAdvanceTable;

