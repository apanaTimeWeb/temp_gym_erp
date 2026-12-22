// DATA FLOW: Form/row action intent → useManagerAttendanceTrackingMutations → API POST with UUIDv4 Idempotency-Key → scoped query invalidation.
'use client';
import { useRef, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { useTranslations } from 'next-intl';

import type { ManagerToastType } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/ManagerAttendanceTrackingLocalToastTypes';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalDomainError';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalGetErrorMessage';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalIdempotency';

import { ManagerAttendanceTrackingApi } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.api';
import { ManagerAttendanceTrackingQueryKeys } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.query_keys';
import { MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import { EMPTY_ATTENDANCE_FORM } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking_form_defaults.constants';
import { useAttendanceTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingQueries';
import type { AttendanceFormValues } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_form.types';
import type { ManagerMarkAttendanceRequest } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_request.types';

function buildLocalDateRange(startValue: string, endValue?: string): string[] {
  const start = parseISO(startValue);
  const end = endValue ? parseISO(endValue) : start;
  if (Number.isNaN(start.getTime())) return [startValue];
  const finalEnd = Number.isNaN(end.getTime()) || end < start ? start : end;
  const dates: string[] = [];
  for (const cursor = new Date(start); cursor <= finalEnd; cursor.setDate(cursor.getDate() + 1)) {
    dates.push(format(cursor, 'yyyy-MM-dd'));
  }
  return dates;
}

/**
 * @description Orchestrates mark-attendance and checkout mutations with per-intent UUIDv4 Idempotency-Key reuse on retry and tenant-scoped cache invalidation.
 * @dependencies Uses ManagerAttendanceTrackingApi, useAttendanceTenantScope, and TanStack Query v5 useMutation.
 * @edge-case Generates one pure UUIDv4 key per confirmed payload/date intent (never concatenating date strings into the header).
 */
export function useManagerAttendanceTrackingMutations(
  setSaving: (s: boolean) => void,
  setShowModal: (s: boolean) => void,
  setForm: (f: typeof EMPTY_ATTENDANCE_FORM) => void,
  showToast: (msg: string, t: ManagerToastType) => void,
) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const queryClient = useQueryClient();
  const scope = useAttendanceTenantScope();
  const markKeysByIntentRef = useRef<{ fingerprint: string; keys: Map<string, string> } | null>(null);
  const checkOutKeyRef = useRef<{ id: string; key: string } | null>(null);
  const [checkingOutId, setCheckingOutId] = useState<string | null>(null);

  const markAttendanceMutation = useMutation({
    mutationFn: async (data: AttendanceFormValues) => {
      const endDate =
        data.status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.LEAVE && data.endDate
          ? data.endDate
          : data.date;
      const dates = buildLocalDateRange(data.date, endDate);
      const fingerprint = JSON.stringify(data);

      if (markKeysByIntentRef.current?.fingerprint !== fingerprint) {
        markKeysByIntentRef.current = { fingerprint, keys: new Map() };
      }

      let responseMessage = '';
      for (const dateStr of dates) {
        let checkInTime = data.checkIn?.trim() || '';
        if (data.status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.PRESENT && !checkInTime) {
          checkInTime = format(new Date(), 'HH:mm');
        }
        const checkInDate =
          data.type === 'MEMBER' && checkInTime
            ? new Date(`${dateStr}T${checkInTime}:00`)
            : undefined;
        const validCheckIn =
          checkInDate && !Number.isNaN(checkInDate.getTime()) ? checkInDate.toISOString() : undefined;

        const payload: ManagerMarkAttendanceRequest = {
          type: data.type,
          date: dateStr,
          status: data.status,
          ...(data.type === 'MEMBER' && data.memberId ? { memberId: data.memberId } : {}),
          ...(data.type === 'STAFF' && data.staffId ? { staffId: data.staffId } : {}),
          ...(validCheckIn ? { checkIn: validCheckIn } : {}),
        };

        let idempotencyKey = markKeysByIntentRef.current.keys.get(dateStr);
        if (!idempotencyKey) {
          idempotencyKey = ManagerInfrastructureIdempotency();
          markKeysByIntentRef.current.keys.set(dateStr, idempotencyKey);
        }

        const response = await ManagerAttendanceTrackingApi.markAttendance(payload, idempotencyKey);
        if (!response.success) {
          throw new ManagerInfrastructureDomainError(response.message || t('TEXT_GENERIC_ERROR'));
        }
        responseMessage = response.message;
      }
      return responseMessage;
    },
    onMutate: () => setSaving(true),
    onSuccess: (message) => {
      markKeysByIntentRef.current = null;
      if (message) showToast(message, 'success');
      setShowModal(false);
      setForm(EMPTY_ATTENDANCE_FORM);
      void queryClient.invalidateQueries({ queryKey: ManagerAttendanceTrackingQueryKeys.scopedAll(scope) });
    },
    onError: (error) => {
      showToast(ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error');
    },
    onSettled: () => setSaving(false),
  });

  const checkOutMutation = useMutation({
    mutationFn: async (id: string) => {
      if (checkOutKeyRef.current?.id !== id) {
        checkOutKeyRef.current = { id, key: ManagerInfrastructureIdempotency() };
      }
      const response = await ManagerAttendanceTrackingApi.checkOutAttendance(id, checkOutKeyRef.current.key);
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      }
      return response.message;
    },
    onMutate: (id) => setCheckingOutId(id),
    onSuccess: (message) => {
      checkOutKeyRef.current = null;
      if (message) showToast(message, 'success');
      void queryClient.invalidateQueries({ queryKey: ManagerAttendanceTrackingQueryKeys.scopedAll(scope) });
    },
    onError: (error) => {
      showToast(ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error');
    },
    onSettled: () => setCheckingOutId(null),
  });

  const markAttendance = async (data: AttendanceFormValues) => {
    await markAttendanceMutation.mutateAsync(data);
  };

  const checkOutAttendance = async (id: string) => {
    if (checkOutMutation.isPending) return;
    await checkOutMutation.mutateAsync(id);
  };

  return { markAttendance, checkOutAttendance, checkingOutId, isMarking: markAttendanceMutation.isPending };
}
