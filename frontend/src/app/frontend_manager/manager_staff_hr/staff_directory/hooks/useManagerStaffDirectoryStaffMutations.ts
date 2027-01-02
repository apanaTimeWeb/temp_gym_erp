// DATA FLOW: User intent → staff_directory mutation hook → API client → scoped cache invalidation → UI toast.
'use client';

import { useCallback, useMemo, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { ManagerToastType } from '@/components/ui/manager_toast/ManagerToastTypes';
import type { ApiResponse } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';

import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureToManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureToManagerMinorUnits';
import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/staff_directory/api/manager_staff_hr_staff_directory.api';
import { ManagerStaffPayrollAndAttendanceQueryKeys } from '@/app/frontend_manager/manager_staff_hr/staff_directory/api/manager_staff_hr_staff_directory.query_keys';
import type { Staff } from '@/app/frontend_manager/manager_staff_hr/staff_directory/types/manager_staff_hr_staff_directory.types';
import { ManagerStaffDirectoryDomainError } from '@/app/frontend_manager/manager_staff_hr/staff_directory/utils/ManagerStaffDirectoryDomainError';
import { getManagerStaffDirectoryErrorMessage } from '@/app/frontend_manager/manager_staff_hr/staff_directory/utils/ManagerStaffDirectoryErrorMessage';

function requireSuccess<T>(response: ApiResponse<T>, fallbackMessage: string): Extract<ApiResponse<T>, { success: true }> {
  if (!response.success) {
    throw new ManagerStaffDirectoryDomainError(response.message || fallbackMessage, response.statusCode, response.errorCode);
  }
  return response;
}

/**
 * @description Coordinates Staff Directory create, update, delete, and status toggle mutations with fingerprinted Idempotency-Key handling.
 */
export function useManagerStaffPayrollAndAttendanceStaffMutations(
  _staff: Staff[],
  editId: string | null,
  setShowModal: (value: boolean) => void,
  setSaving: (value: boolean) => void,
  showToast: (message: string, type: ManagerToastType) => void,
) {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
  const saveIntentKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const deleteIntentKeysRef = useRef(new Map<string, string>());
  const toggleIntentKeysRef = useRef(new Map<string, string>());

  const saveStaffMutation = useMutation({
    mutationFn: async (data: Omit<Partial<Staff>, 'joinDate'> & { joinDate?: string | Date; salary?: string | number; idempotencyKey: string }) => {
      const pickTrimmed = (value: string | undefined) => {
        const trimmed = value?.trim();
        return trimmed ? trimmed : undefined;
      };
      const cleanPayload: Omit<Partial<Staff>, 'joinDate'> & { joinDate?: string | Date } = {
        ...(pickTrimmed(data.name) ? { name: pickTrimmed(data.name) } : {}),
        ...(pickTrimmed(data.email) ? { email: pickTrimmed(data.email) } : {}),
        ...(pickTrimmed(data.phone) ? { phone: pickTrimmed(data.phone) } : {}),
        ...(pickTrimmed(data.role) ? { role: pickTrimmed(data.role) } : {}),
        salary: ManagerInfrastructureToManagerMinorUnits(Number(data.salary || 0)),
        ...(data.gender ? { gender: data.gender } : {}),
        ...(pickTrimmed(data.address) ? { address: pickTrimmed(data.address) } : {}),
        ...(pickTrimmed(data.department) ? { department: pickTrimmed(data.department) } : {}),
        ...(data.salaryType ? { salaryType: data.salaryType } : {}),
        ...(data.paymentCycle ? { paymentCycle: data.paymentCycle } : {}),
        joinDate: data.joinDate ? new Date(data.joinDate) : new Date(),
        isActive: data.isActive ?? true,
        ...(pickTrimmed(data.aadhaar) ? { aadhaar: pickTrimmed(data.aadhaar) } : {}),
        ...(pickTrimmed(data.panNumber) ? { panNumber: pickTrimmed(data.panNumber) } : {}),
        ...(pickTrimmed(data.bankAccountNumber) ? { bankAccountNumber: pickTrimmed(data.bankAccountNumber) } : {}),
        ...(pickTrimmed(data.bankName) ? { bankName: pickTrimmed(data.bankName) } : {}),
        ...(pickTrimmed(data.ifscCode) ? { ifscCode: pickTrimmed(data.ifscCode) } : {}),
        ...(pickTrimmed(data.upiId) ? { upiId: pickTrimmed(data.upiId) } : {}),
        ...(pickTrimmed(data.emergencyContactName) ? { emergencyContactName: pickTrimmed(data.emergencyContactName) } : {}),
        ...(pickTrimmed(data.emergencyContactPhone) ? { emergencyContactPhone: pickTrimmed(data.emergencyContactPhone) } : {}),
        ...(Array.isArray(data.certifications) ? { certifications: data.certifications } : {}),
        ...(pickTrimmed(data.temporaryPassword) ? { temporaryPassword: pickTrimmed(data.temporaryPassword) } : {}),
      };
      const response = editId
        ? await ManagerStaffPayrollAndAttendanceApi.updateStaff(editId, cleanPayload, data.idempotencyKey)
        : await ManagerStaffPayrollAndAttendanceApi.createStaff(cleanPayload, data.idempotencyKey);
      return requireSuccess(response, t('TEXT_GENERIC_ERROR'));
    },
    onMutate: () => setSaving(true),
    onSuccess: (response) => {
      void queryClient.invalidateQueries({ queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.scopedAll(scope) });
      showToast(response.message, 'success');
      saveIntentKeyRef.current = null;
      setShowModal(false);
    },
    onError: (error) => { showToast(getManagerStaffDirectoryErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); },
    onSettled: () => setSaving(false),
  });

  const deleteStaffMutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      requireSuccess(await ManagerStaffPayrollAndAttendanceApi.deleteStaff(id, idempotencyKey), t('TEXT_GENERIC_ERROR')),
    onMutate: () => setSaving(true),
    onSuccess: (response, variables) => {
      void queryClient.invalidateQueries({ queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.scopedAll(scope) });
      deleteIntentKeysRef.current.delete(variables.id);
      showToast(response.message, 'success');
    },
    onError: (error) => { showToast(getManagerStaffDirectoryErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); },
    onSettled: () => setSaving(false),
  });

  const toggleStaffStatusMutation = useMutation({
    mutationFn: async ({ id, isActive, idempotencyKey }: { id: string; isActive: boolean; idempotencyKey: string }) =>
      requireSuccess(await ManagerStaffPayrollAndAttendanceApi.updateStaff(id, { isActive }, idempotencyKey), t('TEXT_GENERIC_ERROR')),
    onMutate: () => setSaving(true),
    onSuccess: (response, variables) => {
      void queryClient.invalidateQueries({ queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.scopedAll(scope) });
      toggleIntentKeysRef.current.delete(variables.id);
      showToast(response.message, 'success');
    },
    onError: (error) => { showToast(getManagerStaffDirectoryErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); },
    onSettled: () => setSaving(false),
  });

  const clearSaveIntentKey = useCallback(() => { saveIntentKeyRef.current = null; }, []);

  const saveStaff = async (data: Omit<Partial<Staff>, 'joinDate'> & { joinDate?: string | Date; salary?: string | number }) => {
    const fingerprint = JSON.stringify({
      editId: editId ?? 'create', name: data.name ?? '', email: data.email ?? '', phone: data.phone ?? '', role: data.role ?? '',
      salary: Number(data.salary || 0), advanceSalary: Number(data.advanceSalary || 0), isActive: data.isActive ?? true,
      joinDate: data.joinDate instanceof Date ? data.joinDate.toISOString() : (data.joinDate ?? ''),
      aadhaar: data.aadhaar ?? '', upiId: data.upiId ?? '', bankAccountNumber: data.bankAccountNumber ?? '',
    });
    const idempotencyKey = saveIntentKeyRef.current?.fingerprint === fingerprint ? saveIntentKeyRef.current.key : ManagerInfrastructureIdempotency();
    saveIntentKeyRef.current = { fingerprint, key: idempotencyKey };
    return saveStaffMutation.mutateAsync({ ...data, idempotencyKey });
  };
  const deleteStaff = async (id: string) => {
    const idempotencyKey = deleteIntentKeysRef.current.get(id) ?? ManagerInfrastructureIdempotency();
    deleteIntentKeysRef.current.set(id, idempotencyKey);
    return deleteStaffMutation.mutateAsync({ id, idempotencyKey });
  };
  const toggleStaffStatus = async (item: Staff) => {
    const idempotencyKey = toggleIntentKeysRef.current.get(item.id) ?? ManagerInfrastructureIdempotency();
    toggleIntentKeysRef.current.set(item.id, idempotencyKey);
    return toggleStaffStatusMutation.mutateAsync({ id: item.id, isActive: !item.isActive, idempotencyKey });
  };

  return { saveStaff, deleteStaff, toggleStaffStatus, clearSaveIntentKey };
}
