"use client";
// RESPONSIBILITY: Owns React Hook Form state, automatic payroll amount calculation, dirty-state protection, and modal lifecycle.
// DATA FLOW: Staff query → selected staff/month → form amount → Zod validation → HR payroll mutation → TanStack Query refresh.

import { useCallback, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { useForm, useWatch } from 'react-hook-form';
import {
  ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE,
  EMPTY_PAYROLL_FORM,
} from '@/app/frontend_admin/admin_finance/finance_payroll_management/constants/AdminFinancePayrollManagementConstants';
import { useAdminFinancePayrollManagementUnsavedChangesGuard } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementUnsavedChangesGuard';
import { useAdminFinancePayrollManagementViewModel } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementViewModel';
import { payrollFormSchema } from '@/app/frontend_admin/admin_finance/finance_payroll_management/schemas/AdminFinancePayrollManagementPayrollFormSchema';
import type { PayrollFormValues } from '@/app/frontend_admin/admin_finance/finance_payroll_management/types/AdminFinancePayrollManagementTypes';
import { applyAdminFinancePayrollManagementApiValidationErrors } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementApiResponse';
import { AdminFinancePayrollManagementFromMinorUnits } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementCurrencyUnits';
import { AdminFinancePayrollManagementFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementFormatCurrency';

/** Owns payroll form state and derives the read-only amount from the selected staff record. */
export function useAdminFinancePayrollManagementPayrollModalForm() {
  const locale = useLocale();
  const t = useTranslations();
  const { showPayrollModal, setShowPayrollModal, savePayroll, saving, staff } = useAdminFinancePayrollManagementViewModel();
  const form = useForm<PayrollFormValues>({ resolver: zodResolver(payrollFormSchema), defaultValues: EMPTY_PAYROLL_FORM });
  const { register, handleSubmit, reset, setValue, control, formState: { errors, isDirty } } = form;
  const { confirmDiscardIfDirty } = useAdminFinancePayrollManagementUnsavedChangesGuard(isDirty);
  const formValues = useWatch({ control });
  const selectedStaffId = formValues?.staffId ?? EMPTY_PAYROLL_FORM.staffId;
  const selectedMonth = formValues?.month ?? EMPTY_PAYROLL_FORM.month;

  const selectedStaff =
    selectedStaffId && selectedMonth
      ? staff.find((item) => String(item.id) === String(selectedStaffId))
      : undefined;

  let calculationInfo = '';
  if (selectedStaff) {
    const advanceMinor = selectedStaff.advanceSalary ?? 0;
    const netMinor = Math.max(0, selectedStaff.salary - advanceMinor);
    const baseText = AdminFinancePayrollManagementFormatCurrency(selectedStaff.salary, ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE, locale);
    const advanceText = AdminFinancePayrollManagementFormatCurrency(advanceMinor, ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE, locale);
    const netText = AdminFinancePayrollManagementFormatCurrency(netMinor, ADMIN_FINANCE_PAYROLL_DEFAULT_CURRENCY_CODE, locale);
    calculationInfo =
      advanceMinor > 0
        ? t('hr.admin_hr_payroll_modal.calcWithAdvance', { base: baseText, advance: advanceText, net: netText })
        : t('hr.admin_hr_payroll_modal.calcNoAdvance', { base: baseText });
  }

  // EFFECT: Resets the payroll draft when the modal opens.
  useEffect(() => {
    if (showPayrollModal) reset(EMPTY_PAYROLL_FORM);
  }, [reset, showPayrollModal]);

  // EFFECT: Keeps the derived numeric amount field synchronized with the selected staff record.
  useEffect(() => {
    if (!selectedStaff) return;
    const baseSalaryMajor = AdminFinancePayrollManagementFromMinorUnits(selectedStaff.salary);
    const advanceMajor = selectedStaff.advanceSalary ? AdminFinancePayrollManagementFromMinorUnits(selectedStaff.advanceSalary) : 0;
    const netAmountMajor = Math.max(0, baseSalaryMajor - advanceMajor);
    setValue('amount', netAmountMajor, { shouldDirty: true });
  }, [selectedStaff, setValue]);

  const handleClose = useCallback(async () => {
    if (await confirmDiscardIfDirty()) setShowPayrollModal(false);
  }, [confirmDiscardIfDirty, setShowPayrollModal]);

  const savePayrollWithValidation = useCallback(
    async (data: PayrollFormValues) => {
      try {
        await savePayroll({ ...data, staffId: data.staffId });
      } catch (error) {
        applyAdminFinancePayrollManagementApiValidationErrors(error, form.getValues(), form.setError);
      }
    },
    [form, savePayroll],
  );

  return { showPayrollModal, setShowPayrollModal, savePayroll: savePayrollWithValidation, saving, staff, calculationInfo, register, handleSubmit, control, errors, handleClose };
}
