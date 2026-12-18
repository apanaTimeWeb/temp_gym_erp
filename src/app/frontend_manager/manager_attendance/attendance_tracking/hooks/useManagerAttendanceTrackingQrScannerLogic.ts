'use client';
// DATA FLOW: Feature inputs and URL/local UI state → custom hook → module-owned API/TanStack Query or Zustand state → owning feature UI/result.

import { useCallback, useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/ManagerAttendanceTrackingLocalEnvConfig';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalDomainError';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalShowErrorToast';

import { ManagerAttendanceTrackingApi } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.api';
import { MANAGER_ATTENDANCE_TRACKING_QR_STATUS_ACTIVE, MANAGER_ATTENDANCE_TRACKING_QR_STATUS_EXPIRED } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import {
  MANAGER_QR_DEMO_ACTIVE_TOKEN,
  MANAGER_QR_DEMO_EXPIRED_TOKEN,
  MANAGER_QR_INITIAL_HISTORY,
  MANAGER_QR_SCAN_DELAY_MS,
  MANAGER_QR_STATUS_IDLE,
  MANAGER_QR_STATUS_SCANNING,
} from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking_qr_scanner.constants';
import { ManagerAttendanceTrackingQueryKeys } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.query_keys';
import type { ManagerQrScanStatus, ManagerQrScanHistoryRecord } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_qr_scanner.types';
import type { MemberSnapshot } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_snapshot.types';
import type { Attendance } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

export function useManagerAttendanceTrackingQrScannerLogic() {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const queryClient = useQueryClient();
  const checkInKeyRef = useRef<string | null>(null);
  const [status, setStatus] = useState<ManagerQrScanStatus>(MANAGER_QR_STATUS_IDLE);
  const [history, setHistory] = useState<ManagerQrScanHistoryRecord[]>([...MANAGER_QR_INITIAL_HISTORY]);
  const [currentMember, setCurrentMember] = useState<MemberSnapshot | null>(null);
  const [scanValue, setScanValue] = useState('');

  const resolveMember = useCallback(async (rawScanValue: string) => {
    const normalized = rawScanValue.trim();
    if (!normalized) return;
    setScanValue(normalized);
    setStatus(MANAGER_QR_STATUS_SCANNING);
    try {
      const response = await ManagerAttendanceTrackingApi.fetchAttendanceMembers({ search: normalized });
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message || t('COPY_NO_MATCHING_MEMBER'));
      }
      const matchedMember = response.data?.members?.find((member) =>
        String(member.id).toLowerCase() === normalized.toLowerCase() || member.name.toLowerCase() === normalized.toLowerCase(),
      );
      if (!matchedMember) {
        setCurrentMember(null);
        checkInKeyRef.current = null;
        setStatus(MANAGER_QR_STATUS_IDLE);
        ManagerInfrastructureShowErrorToast(new ManagerInfrastructureDomainError(t('COPY_NO_MATCHING_MEMBER')), 'manager-qr-member-not-found');
        return;
      }
      setCurrentMember(matchedMember);
      setStatus(
        matchedMember.status === MANAGER_ATTENDANCE_TRACKING_QR_STATUS_ACTIVE
          ? MANAGER_ATTENDANCE_TRACKING_QR_STATUS_ACTIVE
          : MANAGER_ATTENDANCE_TRACKING_QR_STATUS_EXPIRED,
      );
    } catch (error: unknown) {
      setCurrentMember(null);
      checkInKeyRef.current = null;
      setStatus(MANAGER_QR_STATUS_IDLE);
      ManagerInfrastructureShowErrorToast(error, 'manager-qr-resolve-error');
    }
  }, [t]);

  const handleSimulateScan = useCallback((simulateActive: boolean) => {
    if (!ManagerEnvConfig.demoMode) return;
    const demoToken = simulateActive ? MANAGER_QR_DEMO_ACTIVE_TOKEN : MANAGER_QR_DEMO_EXPIRED_TOKEN;
    setScanValue(demoToken);
    setStatus(MANAGER_QR_STATUS_SCANNING);
    window.setTimeout(() => { void resolveMember(demoToken); }, MANAGER_QR_SCAN_DELAY_MS);
  }, [resolveMember]);

  const handleCheckIn = useCallback(async () => {
    if (!currentMember || currentMember.status !== MANAGER_ATTENDANCE_TRACKING_QR_STATUS_ACTIVE) return;
    try {
      checkInKeyRef.current ??= ManagerInfrastructureIdempotency();
      const nowIso = new Date().toISOString();
      const response = await ManagerAttendanceTrackingApi.markAttendance({
        memberId: currentMember.id,
        date: nowIso.slice(0, 10),
        checkIn: nowIso,
        type: 'MEMBER',
      }, checkInKeyRef.current);
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      }
      const record: Attendance | null = response.data ?? null;
      const recordedId = record?.id ?? checkInKeyRef.current;
      setHistory((current) => [
        {
          id: recordedId,
          time: record?.checkIn ?? nowIso,
          name: record?.member?.name ?? currentMember.name,
        },
        ...current,
      ]);
      await queryClient.invalidateQueries({ queryKey: ManagerAttendanceTrackingQueryKeys.all });
      setStatus(MANAGER_QR_STATUS_IDLE);
      checkInKeyRef.current = null;
      setCurrentMember(null);
      setScanValue('');
    } catch (error: unknown) {
      ManagerInfrastructureShowErrorToast(error, 'manager-qr-checkin-error');
    }
  }, [currentMember, queryClient, t]);

  const resetStatus = useCallback(() => {
    setStatus(MANAGER_QR_STATUS_IDLE);
    setCurrentMember(null);
    setScanValue('');
  }, []);

  return {
    status,
    history,
    currentMember,
    scanValue,
    setScanValue,
    resolveMember,
    handleSimulateScan,
    handleCheckIn,
    resetStatus,
    demoMode: ManagerEnvConfig.demoMode,
  };
}
