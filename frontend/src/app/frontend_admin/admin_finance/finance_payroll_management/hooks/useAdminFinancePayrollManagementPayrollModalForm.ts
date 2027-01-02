"use client";
// RESPONSIBILITY: Owns React Hook Form state, automatic payroll amount calculation, dirty-state protection, and modal lifecycle.
// DATA FLOW: Staff query → selected staff/month → form amount → Zod validation → HR payroll mutation → TanStack Query refresh.

import { useCallback, useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useForm, useWatch } from 'react-hook-form';
import {
  AdminFinancePayrollManagementApi,
} from '@/app/frontend_admin/admin_finance/finance_payroll_management/api/admin_finance_payroll_management_api';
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

/** Owns payroll form state and derives the read-only amount from the selected staff record or live server breakdown. */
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

  const [applyDeductions, setApplyDeductions] = useState(true);
  const [ptCommissionPct, setPtCommissionPct] = useState('0');

  const selectedStaff =
    selectedStaffId && selectedMonth
      ? staff.find((item) => String(item.id) === String(selectedStaffId))
      : undefined;

  const ptRateNum = Number(ptCommissionPct);
  const ptCommissionRateBps = Number.isFinite(ptRateNum) ? Math.max(0, Math.min(10000, Math.round(ptRateNum * 100))) : 0;
  const canCalculate = Boolean(showPayrollModal && selectedStaffId && /^\d{4}-\d{2}$/.test(selectedMonth));

  const breakdownQuery = useQuery({
    queryKey: ['admin-hr-payroll-breakdown', selectedStaffId, selectedMonth, ptCommissionRateBps],
    enabled: canCalculate,
    queryFn: async () => {
      const res = await AdminFinancePayrollManagementApi.calculatePayroll(selectedStaffId, selectedMonth, ptCommissionRateBps);
      if (!res.success) throw new Error(res.message || 'Unable to calculate payroll breakdown');
      return res.data;
    },
  });
  const breakdown = canCalculate ? (breakdownQuery.data ?? null) : null;
  const breakdownLoading = canCalculate && breakdownQuery.isPending;
  const breakdownError = canCalculate && breakdownQuery.isError;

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
    if (showPayrollModal) {
      reset(EMPTY_PAYROLL_FORM);
    }
  }, [reset, showPayrollModal]);

  // EFFECT: Keeps the derived numeric amount field synchronized with the selected staff record or breakdown.
  useEffect(() => {
    if (applyDeductions && breakdown) {
      setValue('amount', AdminFinancePayrollManagementFromMinorUnits(breakdown.netPayableMinor), { shouldDirty: true });
      return;
    }
    if (!selectedStaff) return;
    const baseSalaryMajor = AdminFinancePayrollManagementFromMinorUnits(selectedStaff.salary);
    const advanceMajor = selectedStaff.advanceSalary ? AdminFinancePayrollManagementFromMinorUnits(selectedStaff.advanceSalary) : 0;
    const netAmountMajor = Math.max(0, baseSalaryMajor - advanceMajor);
    setValue('amount', netAmountMajor, { shouldDirty: true });
  }, [applyDeductions, breakdown, selectedStaff, setValue]);

  const handleClose = useCallback(async () => {
    if (await confirmDiscardIfDirty()) {
      setApplyDeductions(true);
      setPtCommissionPct('0');
      setShowPayrollModal(false);
    }
  }, [confirmDiscardIfDirty, setShowPayrollModal]);

  const savePayrollWithValidation = useCallback(
    async (data: PayrollFormValues) => {
      try {
        const extra = applyDeductions && breakdown ? { applyDeductions: true, ptCommissionRateBps } : {};
        await (savePayroll as (payload: unknown) => Promise<unknown>)({ ...data, staffId: data.staffId, ...extra });
      } catch (error) {
        applyAdminFinancePayrollManagementApiValidationErrors(error, form.getValues(), form.setError);
      }
    },
    [applyDeductions, breakdown, form, ptCommissionRateBps, savePayroll],
  );

  return {
    showPayrollModal, setShowPayrollModal, savePayroll: savePayrollWithValidation, saving, staff, calculationInfo,
    register, handleSubmit, control, errors, handleClose,
    applyDeductions, setApplyDeductions, ptCommissionPct, setPtCommissionPct,
    breakdown, breakdownLoading, breakdownError, selectedStaffId, selectedMonth,
  };
}
