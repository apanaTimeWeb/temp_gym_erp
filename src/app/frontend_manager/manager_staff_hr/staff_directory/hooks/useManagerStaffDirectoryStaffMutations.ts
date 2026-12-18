// DATA FLOW: User intent → this module mutation hook → module API → query invalidation → consuming module UI.
'use client';
import { useCallback, useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { ManagerToastType } from '@/components/ui/manager_toast/ManagerToastTypes';
import { getUser } from '@/lib/api';
import type { ApiResponse } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureToManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureToManagerMinorUnits';

import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/staff_directory/api/manager_staff_hr_staff_directory.api';
import { ManagerStaffPayrollAndAttendanceQueryKeys } from '@/app/frontend_manager/manager_staff_hr/staff_directory/api/manager_staff_hr_staff_directory.query_keys';
import type { Staff } from '@/app/frontend_manager/manager_staff_hr/staff_directory/types/manager_staff_hr_staff_directory.types';
/**
 * @description Coordinates Staff Directory create, update, delete, and status toggle mutations with fingerprinted Idempotency-Key handling.
 * @dependencies Uses ManagerStaffPayrollAndAttendanceApi, ManagerInfrastructureIdempotency, ManagerInfrastructureToManagerMinorUnits, and TanStack Query invalidation.
 * @edge-case Reuses the Idempotency-Key for retries of the same payload fingerprint and invalidates scoped directory queries on success.
 */
function requireSuccess<T>(response: ApiResponse<T>): Extract<ApiResponse<T>, { success: true }> {
  if (!response.success) {
    throw new ManagerInfrastructureDomainError(response.message);
  }
  return response;
}

export function useManagerStaffPayrollAndAttendanceStaffMutations(
  _staff: Staff[],
  editId: string | null,
  setShowModal: (value: boolean) => void,
  setSaving: (value: boolean) => void,
  showToast: (message: string, type: ManagerToastType) => void,
) {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const queryClient = useQueryClient();
  const user = getUser();
  const scope = {
    tenantId: user?.activeTenantId ?? user?.tenantId ?? null,
    userId: user?.id ?? null,
  };
  const saveIntentKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const deleteIntentKeysRef = useRef(new Map<string, string>());
  const toggleIntentKeysRef = useRef(new Map<string, string>());

  const saveStaffMutation = useMutation({
    mutationFn: async (data: Omit<Partial<Staff>, 'joinDate'> & { joinDate?: string | Date; salary?: string | number; idempotencyKey: string }) => {
      const payload: Omit<Partial<Staff>, 'joinDate'> & { joinDate?: string | Date } = {
        ...data,
        salary: ManagerInfrastructureToManagerMinorUnits(Number(data.salary || 0)),
        advanceSalary: ManagerInfrastructureToManagerMinorUnits(Number(data.advanceSalary || 0)),
        joinDate: data.joinDate ? new Date(data.joinDate) : new Date(),
        isActive: data.isActive ?? true,
      };
      const response = editId
        ? await ManagerStaffPayrollAndAttendanceApi.updateStaff(editId, payload, data.idempotencyKey)
        : await ManagerStaffPayrollAndAttendanceApi.createStaff(payload, data.idempotencyKey);
      return requireSuccess(response);
    },
    onMutate: () => setSaving(true),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.scopedAll(scope) });
      showToast(response.message, 'success');
      saveIntentKeyRef.current = null;
      setShowModal(false);
    },
    onError: (error) => { showToast(ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); },
    onSettled: () => setSaving(false),
  });

  const deleteStaffMutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerStaffPayrollAndAttendanceApi.deleteStaff(id, idempotencyKey);
      return requireSuccess(response);
    },
    onMutate: () => setSaving(true),
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({ queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.scopedAll(scope) });
      deleteIntentKeysRef.current.delete(variables.id);
      showToast(response.message, 'success');
    },
    onError: (error) => { showToast(ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); },
    onSettled: () => setSaving(false),
  });

  const toggleStaffStatusMutation = useMutation({
    mutationFn: async ({ id, isActive, idempotencyKey }: { id: string; isActive: boolean; idempotencyKey: string }) => {
      const response = await ManagerStaffPayrollAndAttendanceApi.updateStaff(id, { isActive }, idempotencyKey);
      return requireSuccess(response);
    },
    onMutate: () => setSaving(true),
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({ queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.scopedAll(scope) });
      toggleIntentKeysRef.current.delete(variables.id);
      showToast(response.message, 'success');
    },
    onError: (error) => { showToast(ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); },
    onSettled: () => setSaving(false),
  });

  const clearSaveIntentKey = useCallback(() => {
    saveIntentKeyRef.current = null;
  }, []);

  const saveStaff = async (data: Omit<Partial<Staff>, 'joinDate'> & { joinDate?: string | Date; salary?: string | number }) => {
    const fingerprint = JSON.stringify({
      editId: editId ?? 'create',
      name: data.name ?? '',
      email: data.email ?? '',
      phone: data.phone ?? '',
      role: data.role ?? '',
      salary: Number(data.salary || 0),
      advanceSalary: Number(data.advanceSalary || 0),
      isActive: data.isActive ?? true,
      joinDate: data.joinDate instanceof Date ? data.joinDate.toISOString() : (data.joinDate ?? ''),
      aadhaar: data.aadhaar ?? '',
      upiId: data.upiId ?? '',
      bankAccountNumber: data.bankAccountNumber ?? '',
    });
    const idempotencyKey = saveIntentKeyRef.current?.fingerprint === fingerprint
      ? saveIntentKeyRef.current.key
      : ManagerInfrastructureIdempotency();
    saveIntentKeyRef.current = { fingerprint, key: idempotencyKey };
    return saveStaffMutation.mutateAsync({ ...data, idempotencyKey });
  };
  const deleteStaff = async (id: string) => {
    const idempotencyKey = deleteIntentKeysRef.current.get(id) ?? ManagerInfrastructureIdempotency();
    deleteIntentKeysRef.current.set(id, idempotencyKey);
    return deleteStaffMutation.mutateAsync({ id, idempotencyKey });
  };
  const toggleStaffStatus = async (item: Staff) => {
    const nextStatus = !item.isActive;
    const idempotencyKey = toggleIntentKeysRef.current.get(item.id) ?? ManagerInfrastructureIdempotency();
    toggleIntentKeysRef.current.set(item.id, idempotencyKey);
    return toggleStaffStatusMutation.mutateAsync({ id: item.id, isActive: nextStatus, idempotencyKey });
  };

  return { saveStaff, deleteStaff, toggleStaffStatus, clearSaveIntentKey };
}
