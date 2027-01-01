// DATA FLOW: Payroll/advance/due intent → mutation hook → API client → scoped cache invalidation → UI toast.
'use client';

import { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { ManagerToastType } from '@/components/ui/manager_toast/ManagerToastTypes';
import type { ApiResponse } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';

import { ManagerInfrastructureToManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureToManagerMinorUnits';
import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.api';
import { ManagerStaffPayrollAndAttendanceQueryKeys } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.query_keys';
import { HR_PENDING_STATUS } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/constants/manager_staff_payroll_and_attendance_shared.constants';
import type { Payroll, Staff } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/types/manager_staff_hr_payroll_and_ledger.types';
import { ManagerPayrollAndLedgerDomainError } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerPayrollAndLedgerDomainError';
import { getManagerPayrollAndLedgerErrorMessage } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerPayrollAndLedgerErrorMessage';
import { printManagerStaffPayrollAndAttendancePayslip } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerStaffPayrollAndAttendanceExportUtils';

function requireSuccess<T>(response: ApiResponse<T>, fallbackMessage: string): Extract<ApiResponse<T>, { success: true }> {
  if (!response.success) {
    throw new ManagerPayrollAndLedgerDomainError(response.message || fallbackMessage, response.statusCode, response.errorCode);
  }
  return response;
}

/**
 * @description Owns payroll generation, creation, settlement, advance, and due-payment mutations with scoped invalidation.
 */
export function useManagerStaffPayrollAndAttendancePayrollMutations(
  staff: Staff[],
  payrolls: Payroll[],
  setShowPayrollModal: (value: boolean) => void,
  setSaving: (value: boolean) => void,
  showToast: (message: string, type: ManagerToastType) => void,
) {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
  const invalidateScopedAll = () => queryClient.invalidateQueries({ queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.scopedAll(scope) });

  const bulkGeneratePayrollMutation = useMutation({
    mutationFn: async ({ month, idempotencyKey }: { month: string; idempotencyKey: string }) =>
      requireSuccess(await ManagerStaffPayrollAndAttendanceApi.generatePayrolls(month, idempotencyKey), t('TEXT_GENERIC_ERROR')),
    onMutate: () => setSaving(true),
    onSuccess: (response) => {
      void invalidateScopedAll();
      showToast(response.message, 'success');
    },
    onError: (error) => { showToast(getManagerPayrollAndLedgerErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); },
    onSettled: () => setSaving(false),
  });

  const savePayrollMutation = useMutation({
    mutationFn: async (data: Partial<Payroll> & { amount?: string | number; idempotencyKey: string }) => {
      const staffMember = staff.find((item) => String(item.id) === String(data.staffId));
      if (!staffMember) throw new ManagerPayrollAndLedgerDomainError(t('TEXT_GENERIC_ERROR'));
      const amount = ManagerInfrastructureToManagerMinorUnits(Number(data.amount || 0));
      const paidAmount = ManagerInfrastructureToManagerMinorUnits(Number(data.paidAmount || 0));
      const pendingAmount = Math.max(0, amount - paidAmount);
      const notes = typeof data.notes === 'string' && data.notes.trim() ? data.notes.trim() : undefined;
      const payload = {
        staffId: String(data.staffId), month: String(data.month ?? ''), amount, paidAmount, pendingAmount,
        ...(data.netPayable !== undefined ? { netPayable: Number(data.netPayable) } : {}),
        status: pendingAmount === 0 ? 'PAID' : HR_PENDING_STATUS,
        ...(paidAmount > 0 ? { paidAt: new Date().toISOString() } : {}), ...(notes ? { notes } : {}),
      };
      return requireSuccess(await ManagerStaffPayrollAndAttendanceApi.createPayroll(payload, data.idempotencyKey), t('TEXT_GENERIC_ERROR'));
    },
    onMutate: () => setSaving(true),
    onSuccess: (response) => {
      if (!response.data) return;
      void invalidateScopedAll();
      showToast(response.message, 'success');
      setShowPayrollModal(false);
    },
    onError: (error) => { showToast(getManagerPayrollAndLedgerErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); },
    onSettled: () => setSaving(false),
  });

  const markPayrollPaidMutation = useMutation({
    mutationFn: async ({ id, amount, idempotencyKey }: { id: string; amount: number; idempotencyKey: string }) => {
      const payroll = payrolls.find((item) => String(item.id) === String(id));
      if (!payroll) throw new ManagerPayrollAndLedgerDomainError(t('TEXT_GENERIC_ERROR'));
      const paidAmount = (payroll.paidAmount || 0) + amount;
      const pendingAmount = Math.max(0, payroll.amount - paidAmount);
      return requireSuccess(
        await ManagerStaffPayrollAndAttendanceApi.updatePayroll(
          id,
          { paidAmount, pendingAmount, status: pendingAmount === 0 ? 'PAID' : HR_PENDING_STATUS },
          idempotencyKey,
        ),
        t('TEXT_GENERIC_ERROR'),
      );
    },
    onSuccess: (response) => {
      if (!response.data) return;
      void invalidateScopedAll();
      showToast(response.message, 'success');
    },
    onError: (error) => { showToast(getManagerPayrollAndLedgerErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); },
  });

  const giveAdvanceMutation = useMutation({
    mutationFn: async ({ data, idempotencyKey }: { data: { staffId: string; amount: number; notes?: string; date?: string; paymentMode?: string }; idempotencyKey: string }) =>
      requireSuccess(await ManagerStaffPayrollAndAttendanceApi.giveStaffAdvance(data, idempotencyKey), t('TEXT_GENERIC_ERROR')),
    onMutate: () => setSaving(true),
    onSuccess: (response) => {
      void invalidateScopedAll();
      showToast(response.message, 'success');
    },
    onError: (error) => { showToast(getManagerPayrollAndLedgerErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); },
    onSettled: () => setSaving(false),
  });

  const payDueMutation = useMutation({
    mutationFn: async ({ data, idempotencyKey }: { data: { staffId: string; amount: number; notes?: string; date?: string; paymentMode?: string }; idempotencyKey: string }) =>
      requireSuccess(await ManagerStaffPayrollAndAttendanceApi.payStaffDue(data, idempotencyKey), t('TEXT_GENERIC_ERROR')),
    onMutate: () => setSaving(true),
    onSuccess: (response) => {
      void invalidateScopedAll();
      showToast(response.message, 'success');
    },
    onError: (error) => { showToast(getManagerPayrollAndLedgerErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); },
    onSettled: () => setSaving(false),
  });

  const bulkGeneratePayroll = async (month: string, idempotencyKey: string) => { await bulkGeneratePayrollMutation.mutateAsync({ month, idempotencyKey }); };
  const downloadPayslip = async (payrollId: string) => {
    const payroll = payrolls.find((item) => item.id === payrollId);
    if (payroll) printManagerStaffPayrollAndAttendancePayslip(payroll);
  };

  return {
    savePayroll: async (data: Partial<Payroll> & { amount?: string | number; idempotencyKey: string }) => { await savePayrollMutation.mutateAsync(data); },
    markPayrollPaid: async (id: string, amount: number, idempotencyKey: string) => { await markPayrollPaidMutation.mutateAsync({ id, amount, idempotencyKey }); },
    bulkGeneratePayroll,
    downloadPayslip,
    giveAdvance: async (data: { staffId: string; amount: number; notes?: string; date?: string; paymentMode?: string }, idempotencyKey: string) => { await giveAdvanceMutation.mutateAsync({ data, idempotencyKey }); },
    payDue: async (data: { staffId: string; amount: number; notes?: string; date?: string; paymentMode?: string }, idempotencyKey: string) => { await payDueMutation.mutateAsync({ data, idempotencyKey }); },
  };
}
