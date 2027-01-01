"use client";
// RESPONSIBILITY: Owns create/update mutations and single-intent UUIDv4 idempotency lifecycle for staff attendance.
// DATA FLOW: modal submit / confirm → AdminAttendanceApi → server reconciliation & deduplicated toast.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { AdminAttendanceApi } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/api/admin_attendance_dashboard_api';
import { STAFF_ROLE_LABEL_KEYS } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardConstants';
import {
  ADMIN_ATTENDANCE_QUERY_KEYS,
  type AttendanceQueryTenantScope,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardQueryKeys';
import type { CreateStaffAttendanceDto } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';
import { AdminAttendanceDashboardApiResponseError } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardApiResponse';
import { toast } from '@/lib/toast';

interface StaffMutationCallbacks {
  tenantScope: AttendanceQueryTenantScope;
  onSuccessBanner: (message: string) => void;
  onCloseAfterSuccess: () => void;
  onServerError: (message: string, error: unknown) => void;
}

interface IdempotencyIntentState {
  fingerprint: string;
  key: string;
}

function buildIntentFingerprint(dto: CreateStaffAttendanceDto, editingId?: string): string {
  return JSON.stringify({
    editingId: editingId ?? null,
    staffId: dto.staffId ?? null,
    name: dto.name,
    role: dto.role,
    branchName: dto.branchName,
    shift: dto.shift,
    checkInTime: dto.checkInTime,
    checkOutTime: dto.checkOutTime ?? null,
    status: dto.status,
    date: dto.date,
    adminNotes: dto.adminNotes ?? null,
  });
}

/**
 * @description Executes create/update staff attendance punches with once-per-intent Idempotency-Key reused across retries.
 * @dependencies Consumes AdminAttendanceApi, ADMIN_ATTENDANCE_QUERY_KEYS, @/lib/toast with deterministic IDs.
 * @edge-case Reuses the key only when retrying the exact same payload intent; generates a fresh UUIDv4 on changed payload or cancel.
 */
export function useAdminAttendanceDashboardStaffMutation({
  tenantScope,
  onSuccessBanner,
  onCloseAfterSuccess,
  onServerError,
}: StaffMutationCallbacks) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const idempotencyIntentRef = useRef<IdempotencyIntentState | null>(null);

  const mutation = useMutation({
    mutationFn: async ({
      dto,
      editingId,
      idempotencyKey,
    }: {
      dto: CreateStaffAttendanceDto;
      editingId?: string;
      idempotencyKey: string;
    }) => {
      if (editingId) {
        return AdminAttendanceApi.updateStaffAttendanceRecord(editingId, dto, idempotencyKey);
      }
      return AdminAttendanceApi.createStaffAttendanceRecord(dto, idempotencyKey);
    },
    onSuccess: (response, variables) => {
      idempotencyIntentRef.current = null;
      const localizedRole = t(STAFF_ROLE_LABEL_KEYS[variables.dto.role]);
      const bannerText = response.message?.trim()
        ? response.message
        : variables.editingId
          ? t('attendance.staff.feedback.updated', { name: variables.dto.name, role: localizedRole })
          : t('attendance.staff.feedback.created', { name: variables.dto.name, role: localizedRole });
      onSuccessBanner(bannerText);
      toast.success(bannerText, { id: `staff-attendance-${variables.editingId ?? 'create'}-success` });
      // Invalidate staff lists across all branch filters for the active tenant+user without touching other tenants.
      const activeTenant = tenantScope.tenantId?.trim() || 'default-tenant';
      const activeUser = tenantScope.userId?.trim() || 'anon-user';
      void queryClient.invalidateQueries({
        predicate: (query) => {
          const k = query.queryKey;
          return (
            Array.isArray(k) &&
            k[0] === ADMIN_ATTENDANCE_QUERY_KEYS.all[0] &&
            k[1] === ADMIN_ATTENDANCE_QUERY_KEYS.all[1] &&
            k[2] === activeTenant &&
            k[4] === activeUser &&
            k[5] === 'staff-list'
          );
        },
      });
      onCloseAfterSuccess();
    },
    onError: (err, variables) => {
      const isClientDomainError =
        err instanceof AdminAttendanceDashboardApiResponseError &&
        err.statusCode >= StatusCodes.BAD_REQUEST &&
        err.statusCode < StatusCodes.INTERNAL_SERVER_ERROR;
      const message = isClientDomainError ? err.message : t('attendance.staff.errors.saveFailed');
      onServerError(message, err);
      toast.error(message, { id: `staff-attendance-${variables.editingId ?? 'create'}-error` });
    },
  });

  const submitWithIdempotency = useCallback(
    async (dto: CreateStaffAttendanceDto, editingId?: string) => {
      const fingerprint = buildIntentFingerprint(dto, editingId);
      if (idempotencyIntentRef.current?.fingerprint !== fingerprint) {
        idempotencyIntentRef.current = { fingerprint, key: crypto.randomUUID() };
      }
      await mutation.mutateAsync({
        dto,
        editingId,
        idempotencyKey: idempotencyIntentRef.current.key,
      });
    },
    [mutation],
  );

  const resetIdempotencyIntent = useCallback(() => {
    idempotencyIntentRef.current = null;
  }, []);

  return {
    isPending: mutation.isPending,
    submitWithIdempotency,
    resetIdempotencyIntent,
  };
}
