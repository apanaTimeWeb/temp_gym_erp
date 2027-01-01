// DATA FLOW: QR scanner input → useManagerAttendanceTrackingQrScannerLogic → API lookup/markAttendance → scanner state & scoped invalidation.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useTranslations } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/ManagerAttendanceTrackingLocalEnvConfig';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalDomainError';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingLocalShowErrorToast';
import { ManagerAttendanceTrackingApi } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.api';
import { ManagerAttendanceTrackingQueryKeys } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.query_keys';
import { MANAGER_ATTENDANCE_TRACKING_QR_STATUS_ACTIVE, MANAGER_ATTENDANCE_TRACKING_QR_STATUS_EXPIRED } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import {
  MANAGER_QR_DEMO_ACTIVE_TOKEN, MANAGER_QR_DEMO_EXPIRED_TOKEN, MANAGER_QR_INITIAL_HISTORY,
  MANAGER_QR_SCAN_DELAY_MS, MANAGER_QR_STATUS_IDLE, MANAGER_QR_STATUS_SCANNING,
} from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking_qr_scanner.constants';
import { useAttendanceTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingQueries';
import type { ManagerQrScanStatus, ManagerQrScanHistoryRecord } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_qr_scanner.types';
import type { MemberSnapshot } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_snapshot.types';

/**
 * @description Manages QR kiosk scanning, member status verification, and idempotent check-in submission.
 * @edge-case Clears pending simulation timers on unmount, prevents double check-in clicks, and resets idempotency keys on status reset.
 */
export function useManagerAttendanceTrackingQrScannerLogic() {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const queryClient = useQueryClient();
  const scope = useAttendanceTenantScope();
  const checkInKeyRef = useRef<string | null>(null);
  const simulateTimerRef = useRef<number | null>(null);
  const [status, setStatus] = useState<ManagerQrScanStatus>(MANAGER_QR_STATUS_IDLE);
  const [history, setHistory] = useState<ManagerQrScanHistoryRecord[]>([...MANAGER_QR_INITIAL_HISTORY]);
  const [currentMember, setCurrentMember] = useState<MemberSnapshot | null>(null);
  const [scanValue, setScanValue] = useState('');
  const [isCheckingIn, setIsCheckingIn] = useState(false);

  // EFFECT: Cancel any pending simulated scan timeout when the scanner unmounts.
  useEffect(() => () => {
    if (simulateTimerRef.current !== null) {
      window.clearTimeout(simulateTimerRef.current);
      simulateTimerRef.current = null;
    }
  }, []);

  const resolveMember = useCallback(async (rawScanValue: string) => {
    const normalized = rawScanValue.trim();
    if (!normalized) return;
    setScanValue(normalized);
    setStatus(MANAGER_QR_STATUS_SCANNING);
    try {
      const response = await ManagerAttendanceTrackingApi.fetchAttendanceMembers({ search: normalized });
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || t('COPY_NO_MATCHING_MEMBER'));
      const members = response.data?.members ?? [];
      const lower = normalized.toLowerCase();
      const idMatch = members.find((m) => String(m.id).toLowerCase() === lower);
      const nameMatches = idMatch ? [] : members.filter((m) => m.name.toLowerCase() === lower);
      if (!idMatch && nameMatches.length > 1) {
        setCurrentMember(null);
        checkInKeyRef.current = null;
        setStatus(MANAGER_QR_STATUS_IDLE);
        ManagerInfrastructureShowErrorToast(new ManagerInfrastructureDomainError(t('COPY_QR_AMBIGUOUS_MATCH')), 'manager-qr-member-ambiguous', t('TEXT_GENERIC_ERROR'));
        return;
      }
      const matched = idMatch ?? nameMatches[0];
      if (!matched) {
        setCurrentMember(null);
        checkInKeyRef.current = null;
        setStatus(MANAGER_QR_STATUS_IDLE);
        ManagerInfrastructureShowErrorToast(new ManagerInfrastructureDomainError(t('COPY_NO_MATCHING_MEMBER')), 'manager-qr-member-not-found', t('TEXT_GENERIC_ERROR'));
        return;
      }
      setCurrentMember(matched);
      setStatus(matched.status === MANAGER_ATTENDANCE_TRACKING_QR_STATUS_ACTIVE ? MANAGER_ATTENDANCE_TRACKING_QR_STATUS_ACTIVE : MANAGER_ATTENDANCE_TRACKING_QR_STATUS_EXPIRED);
    } catch (error: unknown) {
      setCurrentMember(null);
      checkInKeyRef.current = null;
      setStatus(MANAGER_QR_STATUS_IDLE);
      ManagerInfrastructureShowErrorToast(error, 'manager-qr-resolve-error', t('TEXT_GENERIC_ERROR'));
    }
  }, [t]);

  const handleSimulateScan = useCallback((simulateActive: boolean) => {
    if (!ManagerEnvConfig.demoMode) return;
    if (simulateTimerRef.current !== null) window.clearTimeout(simulateTimerRef.current);
    const demoToken = simulateActive ? MANAGER_QR_DEMO_ACTIVE_TOKEN : MANAGER_QR_DEMO_EXPIRED_TOKEN;
    setScanValue(demoToken);
    setStatus(MANAGER_QR_STATUS_SCANNING);
    simulateTimerRef.current = window.setTimeout(() => { simulateTimerRef.current = null; void resolveMember(demoToken); }, MANAGER_QR_SCAN_DELAY_MS);
  }, [resolveMember]);

  const handleCheckIn = useCallback(async () => {
    if (isCheckingIn || !currentMember || currentMember.status !== MANAGER_ATTENDANCE_TRACKING_QR_STATUS_ACTIVE) return;
    setIsCheckingIn(true);
    try {
      checkInKeyRef.current ??= ManagerInfrastructureIdempotency();
      const now = new Date();
      const nowIso = now.toISOString();
      const localDate = format(now, 'yyyy-MM-dd');
      const response = await ManagerAttendanceTrackingApi.markAttendance(
        { memberId: currentMember.id, date: localDate, checkIn: nowIso, type: 'MEMBER', status: 'PRESENT', checkInMethod: 'QR' },
        checkInKeyRef.current,
      );
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      const record = response.data ?? null;
      setHistory((current) => [{ id: record?.id ?? checkInKeyRef.current!, time: record?.checkIn ?? nowIso, name: record?.member?.name ?? currentMember.name }, ...current]);
      await queryClient.invalidateQueries({ queryKey: ManagerAttendanceTrackingQueryKeys.scopedAll(scope) });
      setStatus(MANAGER_QR_STATUS_IDLE);
      checkInKeyRef.current = null;
      setCurrentMember(null);
      setScanValue('');
    } catch (error: unknown) {
      ManagerInfrastructureShowErrorToast(error, 'manager-qr-checkin-error', t('TEXT_GENERIC_ERROR'));
    } finally {
      setIsCheckingIn(false);
    }
  }, [currentMember, isCheckingIn, queryClient, scope, t]);

  const resetStatus = useCallback(() => {
    checkInKeyRef.current = null;
    setStatus(MANAGER_QR_STATUS_IDLE);
    setCurrentMember(null);
    setScanValue('');
  }, []);

  return {
    status, history, currentMember, scanValue, setScanValue,
    resolveMember, handleSimulateScan, handleCheckIn, resetStatus,
    isCheckingIn, demoMode: ManagerEnvConfig.demoMode,
  };
}
