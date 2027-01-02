"use client";
// RESPONSIBILITY: Form modal for creating a new payroll entry for a staff member in Finance Payroll.
// DATA FLOW: feature data/state and user input → AdminFinancePayrollManagementPayrollModal → accessible UI/events routed to owning hooks

import { useRef } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';
import AdminFinancePayrollManagementBreakdownCard from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/payroll_modal/AdminFinancePayrollManagementBreakdownCard';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/searchable_dropdown/AdminFinancePayrollManagementSearchableDropdown';
import { ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE } from '@/app/frontend_admin/admin_finance/finance_payroll_management/constants/AdminFinancePayrollManagementConstants';
import { useAdminFinancePayrollManagementDialogFocus } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementDialogFocus';
import { useAdminFinancePayrollManagementPayrollModalForm } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementPayrollModalForm';
import { AdminFinancePayrollManagementFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementFormatCurrency';
import { resolveAdminFinancePayrollManagementValidationMessage } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementValidationMessages';

export default function AdminFinancePayrollManagementPayrollModal() {
  const locale = useLocale();
  const t = useTranslations();
  const getValidationMessage = (message: unknown) => resolveAdminFinancePayrollManagementValidationMessage(message, (key) => t(key));

  const {
    showPayrollModal, savePayroll, saving, staff, calculationInfo, register, handleSubmit, control, errors, handleClose,
    applyDeductions, setApplyDeductions, ptCommissionPct, setPtCommissionPct,
    breakdown, breakdownLoading, breakdownError, selectedStaffId, selectedMonth,
  } = useAdminFinancePayrollManagementPayrollModalForm();

  const dialogRef = useRef<HTMLDivElement>(null);
  useAdminFinancePayrollManagementDialogFocus(showPayrollModal, dialogRef, () => {
    void handleClose();
  });
  if (!showPayrollModal) return null;

  return (
    <div
      ref={dialogRef}
      data-admin-dialog="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-hr-payroll-title"
      tabIndex={-1}
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-sm overflow-y-auto"
      data-testid="admin_hr-admin_hr-payroll-modal-control"
    >
      <div className="my-auto w-full max-w-md rounded-2xl shadow-dialog flex flex-col max-h-dialog-desktop overflow-hidden bg-overlay border-2 border-border">
        <div className="flex items-center justify-between px-4 sm:px-8 py-4 sm:py-5 border-b border-border shrink-0 bg-overlay">
          <h2 id="admin-hr-payroll-title" className="text-xl font-bold text-text-primary">
            {t('hr.admin_hr_payroll_modal.text_998b7ddeda')}
          </h2>
          <button
            type="button"
            onClick={() => void handleClose()}
            aria-label={t('hr.admin_hr_payroll_modal.text_77dfd2135f')}
            className="p-2 rounded-full hover:bg-surface-hover motion-safe:transition-colors text-secondary hover:text-primary-text motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 inline-flex items-center justify-center motion-safe:active:scale-95"
            data-testid="admin_hr-admin_hr-payroll-modal-click"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-8 overflow-y-auto flex-1 min-h-0 custom-scrollbar">
          <form
            id="payroll-form"
            onSubmit={handleSubmit((data) => savePayroll({ ...data, staffId: data.staffId }))}
            className="space-y-6"
            data-testid="admin_hr-admin_hr-payroll-modal-submit"
          >
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-secondary">
                {t('hr.admin_hr_payroll_modal.text_261fa12181')}
                <span className="text-danger-text">*</span>
              </label>
              <Controller
                name="staffId"
                control={control}
                render={({ field }) => (
                  <AdminNavigationLayoutSearchableDropdown
                    value={field.value || ''}
                    onChange={field.onChange}
                    placeholder={t('hr.admin_hr_payroll_modal.text_137fc8d360')}
                    ariaLabel={t('hr.admin_hr_payroll_modal.text_261fa12181')}
                    ariaInvalid={Boolean(errors.staffId)}
                    ariaDescribedBy={errors.staffId ? 'admin-hr-payroll-staff-error' : undefined}
                    options={staff.map((s) => ({
                      label: `${s.name} (${s.role}) - ${AdminFinancePayrollManagementFormatCurrency(s.salary, ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE, locale)}`,
                      value: String(s.id),
                    }))}
                    testId="admin_hr-admin_hr-payroll-modal-change"
                  />
                )}
              />
              {errors.staffId && (
                <p id="admin-hr-payroll-staff-error" role="alert" className="text-danger-text text-xs mt-1.5">
                  {getValidationMessage(errors.staffId.message)}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-hr-payroll-month" className="text-sm font-semibold text-secondary">
                {t('hr.admin_hr_payroll_modal.text_082bc378cd')}
                <span className="text-danger-text">*</span>
              </label>
              <input
                id="admin-hr-payroll-month"
                type="month"
                aria-invalid={Boolean(errors.month)}
                aria-describedby={errors.month ? 'admin-hr-payroll-month-error' : undefined}
                {...register('month')}
                className="w-full px-4 py-3 border border-border-input rounded-xl text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-input text-text-primary motion-safe:transition-all motion-safe:duration-base focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11"
                data-testid="admin_hr-admin_hr-payroll-modal-control-2"
              />
              {errors.month && (
                <p id="admin-hr-payroll-month-error" role="alert" className="text-danger-text text-xs mt-1.5">
                  {getValidationMessage(errors.month.message)}
                </p>
              )}
            </div>

            {selectedStaffId && /^\d{4}-\d{2}$/.test(selectedMonth) && (
              <AdminFinancePayrollManagementBreakdownCard
                breakdown={breakdown}
                loading={breakdownLoading}
                error={breakdownError}
                applyDeductions={applyDeductions}
                onToggleApply={setApplyDeductions}
                ptCommissionPct={ptCommissionPct}
                onChangePtCommissionPct={setPtCommissionPct}
              />
            )}

            <div className="space-y-1.5">
              <label htmlFor="admin-hr-payroll-amount" className="text-sm font-semibold text-secondary">
                {t('hr.admin_hr_payroll_modal.text_43dc8532f7')}
                <span className="text-danger-text">*</span>
              </label>
              <input
                id="admin-hr-payroll-amount"
                type="number"
                min="0"
                step="1"
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? 'admin-hr-payroll-amount-error' : undefined}
                onKeyDown={(e) => {
                  if (['e', 'E', '-', '+'].includes(e.key)) e.preventDefault();
                }}
                {...register('amount', { valueAsNumber: true })}
                readOnly
                className="w-full px-4 py-3 border border-dashed border-border rounded-xl text-sm bg-input text-text-primary cursor-default opacity-100 min-h-11 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                data-testid="admin_hr-admin_hr-payroll-modal-control-3"
              />
              {!(applyDeductions && breakdown) && (
                <p className="text-xs text-secondary mt-1.5">
                  {calculationInfo || t('hr.admin_hr_payroll_modal.auto_0b653ad05a')}
                </p>
              )}
              {errors.amount && (
                <p id="admin-hr-payroll-amount-error" role="alert" className="text-danger-text text-xs mt-1.5">
                  {getValidationMessage(errors.amount.message)}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-hr-payroll-notes" className="text-sm font-semibold text-secondary">
                {t('hr.admin_hr_payroll_modal.text_70440046a3')}
              </label>
              <textarea
                id="admin-hr-payroll-notes"
                {...register('notes')}
                rows={3}
                className="w-full px-4 py-3 rounded-xl border border-border-input text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base resize-none bg-input text-text-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11"
                placeholder={t('hr.admin_hr_payroll_modal.text_ba40661c4f')}
                data-testid="admin_hr-admin_hr-payroll-modal-control-4"
              />
            </div>
          </form>
        </div>

        <div className="px-4 sm:px-8 py-4 sm:py-5 border-t border-border flex flex-col sm:flex-row justify-end gap-3 bg-card shrink-0">
          <button
            type="button"
            onClick={() => void handleClose()}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold border border-border text-secondary hover:bg-surface-highlight hover:text-primary-text motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 motion-safe:active:scale-95"
            data-testid="admin_hr-admin_hr-payroll-modal-click-2"
          >
            {t('hr.admin_hr_payroll_modal.text_77dfd2135f')}
          </button>
          <button
            type="submit"
            form="payroll-form"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-8 py-2.5 rounded-xl text-sm font-bold text-on-primary motion-safe:transition-all hover:shadow-dialog motion-safe:active:scale-95 disabled:opacity-70 bg-primary motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11"
            data-testid="admin_hr-admin_hr-payroll-modal-submit-2"
          >
            {saving ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
            ) : (
              <Check size={18} strokeWidth={2} aria-hidden="true" />
            )}
            {saving ? t('hr.admin_hr_payroll_modal.auto_a44beb691d') : t('hr.admin_hr_payroll_modal.auto_feeb8370ab')}
          </button>
        </div>
      </div>
    </div>
  );
}
