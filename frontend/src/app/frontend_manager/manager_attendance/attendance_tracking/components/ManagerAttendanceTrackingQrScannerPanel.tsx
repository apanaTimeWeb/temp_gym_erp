// RESPONSIBILITY: Renders the verification & recent check-ins panel inside the Attendance QR scanner dialog.
'use client';
import { ScanLine, UserCheck, AlertCircle, Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import { MANAGER_QR_STATUS_LABELS } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking_qr_scanner.constants';
import {
  ManagerAttendanceTrackingDisplayValue,
  ManagerAttendanceTrackingFormatTime,
} from '@/app/frontend_manager/manager_attendance/attendance_tracking/utils/ManagerAttendanceTrackingFormatters';
import type { ManagerQrScanHistoryRecord, ManagerQrScanStatus } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_qr_scanner.types';
import type { MemberSnapshot } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_snapshot.types';

interface ManagerAttendanceTrackingQrScannerPanelProps {
  status: ManagerQrScanStatus;
  currentMember: MemberSnapshot | null;
  history: ManagerQrScanHistoryRecord[];
  demoMode: boolean;
  isCheckingIn: boolean;
  onCheckIn: () => void;
  onResetStatus: () => void;
}

export default function ManagerAttendanceTrackingQrScannerPanel({
  status,
  currentMember,
  history,
  demoMode,
  isCheckingIn,
  onCheckIn,
  onResetStatus,
}: ManagerAttendanceTrackingQrScannerPanelProps) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const locale = useLocale();

  return (
    <div className="w-full md:w-96 flex flex-col overflow-y-auto">
      <div className="p-6 border-b border-border flex flex-col justify-center min-h-72">
        {status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.IDLE && (
          <div className="flex flex-col items-center justify-center text-center text-text-secondary h-full">
            <ScanLine size={18} strokeWidth={2} className="mb-4 opacity-40" aria-hidden="true" />
            <p className="text-lg font-medium">{t('COPY_WAITING_SCAN')}</p>
          </div>
        )}

        {status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.SCANNING && (
          <div className="flex flex-col items-center justify-center text-center text-text-primary h-full" role="status" aria-live="polite">
            <Loader2 size={18} strokeWidth={2} className="mb-4 motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
            <p className="text-lg font-bold">{t('COPY_VERIFYING')}</p>
          </div>
        )}

        {(status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ACTIVE || status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.EXPIRED) && (
          <div className="flex flex-col items-center text-center motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
            <div className={`w-28 h-28 rounded-full mb-4 border-4 overflow-hidden relative ${status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ACTIVE ? 'border-success' : 'border-danger'}`}>
              <div className="absolute inset-0 flex items-center justify-center text-4xl font-black text-primary-text bg-primary-subtle" aria-hidden="true">
                {(currentMember?.name?.charAt(0) ?? '?').toUpperCase()}
              </div>
            </div>

            <h3 className="text-2xl font-black text-text-primary">{ManagerAttendanceTrackingDisplayValue(currentMember?.name)}</h3>
            <p className="text-sm font-bold text-text-secondary mb-1">{ManagerAttendanceTrackingDisplayValue(currentMember?.id)}</p>

            <div
              className={`mt-3 px-4 py-1.5 rounded-full text-sm font-bold flex items-center gap-2 ${status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ACTIVE ? 'bg-success text-on-success' : 'bg-danger text-on-danger'}`}
              data-testid="manager_attendance-managerattendanceqrscannermodal-status-badge-1"
            >
              {status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ACTIVE ? (
                <UserCheck size={18} strokeWidth={2} aria-hidden="true" />
              ) : (
                <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />
              )}
              {status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ACTIVE
                ? t(MANAGER_QR_STATUS_LABELS[status])
                : currentMember?.status === 'BANNED'
                  ? t('TEXT_QR_STATUS_BANNED')
                  : currentMember?.status === 'FROZEN'
                    ? t('TEXT_QR_STATUS_FROZEN')
                    : currentMember?.status === 'SUSPENDED'
                      ? t('TEXT_QR_STATUS_SUSPENDED')
                      : t(MANAGER_QR_STATUS_LABELS[status])}
            </div>

            {status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ACTIVE && demoMode && (
              <p className="text-xs text-on-warning font-medium mt-3 bg-warning px-3 py-1 rounded-lg">
                {currentMember?.planName ? t('TEXT_PLAN_LABEL', { value: currentMember.planName }) : t('COPY_MEMBERSHIP_DETAILS_AVAILABLE')}
              </p>
            )}

            <div className="mt-8 w-full">
              {status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.ACTIVE ? (
                <button
                  data-testid="manager_attendance-manager-qr-scanner-check-in"
                  disabled={isCheckingIn}
                  onClick={onCheckIn}
                  className="min-h-11 min-w-44 w-full py-4 bg-success hover:brightness-110 text-on-success text-lg font-black rounded-2xl motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring flex items-center justify-center gap-2 motion-safe:duration-base ease-in-out motion-safe:active:scale-95 disabled:opacity-60"
                  type="button"
                >
                  {isCheckingIn ? (
                    <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
                  ) : (
                    <UserCheck size={18} strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>{isCheckingIn ? t('COPY_CHECKING_IN') : t('COPY_VERIFY_FACE_AMP_CHECK')}</span>
                </button>
              ) : (
                <button
                  data-testid="manager_attendance-manager-qr-scanner-status"
                  onClick={onResetStatus}
                  className="min-h-11 w-full py-4 bg-danger hover:brightness-110 text-on-danger text-lg font-black rounded-2xl motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring flex items-center justify-center gap-2 motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
                  type="button"
                >
                  <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />
                  {currentMember?.status === 'BANNED' || currentMember?.status === 'FROZEN' || currentMember?.status === 'SUSPENDED'
                    ? t('COPY_QR_DISMISS_BLOCKED')
                    : t('COPY_BLOCK_AMP_COLLECT_PAYMENT')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 bg-input p-6 overflow-y-auto">
        <h4 className="text-sm font-bold text-text-primary mb-4 uppercase tracking-wider">{t('COPY_RECENT_CHECK_INS')}</h4>
        <div className="space-y-3">
          {history.map((h) => (
            <div key={h.id} className="bg-overlay border border-border p-3 rounded-xl flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-primary-subtle flex items-center justify-center text-primary-text font-bold shrink-0">
                  {h.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary truncate">{h.name}</p>
                  <p className="text-xs text-text-secondary truncate">{h.id}</p>
                </div>
              </div>
              <span className="text-xs font-bold text-text-secondary bg-input px-2 py-1 rounded-md shrink-0">
                {ManagerAttendanceTrackingFormatTime(h.time, locale)}
              </span>
            </div>
          ))}
          {history.length === 0 && (
            <p className="text-center text-sm text-text-secondary mt-8">{t('COPY_NO_RECENT_CHECK_INS')}</p>
          )}
        </div>
      </div>
    </div>
  );
}
