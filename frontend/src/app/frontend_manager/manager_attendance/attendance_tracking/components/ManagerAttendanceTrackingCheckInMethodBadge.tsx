// RESPONSIBILITY: Renders check-in method badge with semantic solid token pairing and accessible Lucide icons.
'use client';
import type { ReactNode } from 'react';

import { Fingerprint, QrCode, Edit } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { ManagerAttendanceTrackingCheckInMethodBadgeProps } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_check_in_method_badge.types';
import type { CheckInMethod } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';

export function ManagerAttendanceTrackingCheckInMethodBadge({ method }: ManagerAttendanceTrackingCheckInMethodBadgeProps) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');

  if (!method) return <span className="text-text-secondary text-xs">—</span>;

  const normalizedMethod: CheckInMethod = (() => {
    const m = String(method).trim().toUpperCase();
    if (m === 'QR' || m === 'QR_SCAN') return 'QR';
    if (m === 'BIOMETRIC') return 'Biometric';
    return 'Manual';
  })();

  const config: Record<CheckInMethod, { icon: ReactNode; label: string; className: string }> = {
    QR: { icon: <QrCode size={18} strokeWidth={2} aria-hidden="true" />, label: t('COPY_QR'), className: 'bg-info text-on-info' },
    Manual: { icon: <Edit size={18} strokeWidth={2} aria-hidden="true" />, label: t('COPY_MANUAL'), className: 'bg-warning text-on-warning' },
    Biometric: { icon: <Fingerprint size={18} strokeWidth={2} aria-hidden="true" />, label: t('COPY_BIOMETRIC'), className: 'bg-success text-on-success' },
  };
  const { icon, label, className } = config[normalizedMethod] ?? config.Manual;

  return (
    <span
      data-testid={`manager_attendance-attendance-check-in-method-badge-${normalizedMethod.toLowerCase()}`}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-badge font-semibold ${className}`}
    >
      {icon}
      {label}
    </span>
  );
}
