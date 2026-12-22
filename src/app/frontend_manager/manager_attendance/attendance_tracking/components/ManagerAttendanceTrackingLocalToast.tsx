// RESPONSIBILITY: Renders an attendance-tracking-local status or alert toast with severity styling, localized dismiss label, and Lucide X icon.
'use client';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { ManagerToastType } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/ManagerAttendanceTrackingLocalToastTypes';

interface ManagerAttendanceTrackingLocalToastProps {
  message: string;
  type: ManagerToastType;
  onClose: () => void;
  'data-testid'?: string;
}

const TONE_MAP: Record<ManagerToastType, string> = {
  success: 'border-success bg-success-bg text-text-primary',
  error: 'border-danger bg-danger-bg text-text-primary',
  warning: 'border-warning bg-warning-bg text-text-primary',
  info: 'border-info bg-info-bg text-text-primary',
};

export default function ManagerAttendanceTrackingLocalToast({
  message,
  type,
  onClose,
  'data-testid': testId,
}: ManagerAttendanceTrackingLocalToastProps) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  if (!message.trim()) return null;

  return (
    <div
      data-testid={testId}
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={`fixed bottom-4 end-4 z-50 flex max-w-sm items-start justify-between gap-3 rounded-xl border p-3.5 text-sm shadow-toast ${TONE_MAP[type]}`}
    >
      <span className="min-w-0 break-words pt-2">{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label={t('COPY_DISMISS_NOTIFICATION')}
        className="min-h-11 min-w-11 shrink-0 flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-fast"
        data-testid="manager_manager_attendance-attendance-tracking-local-toast-button-dismiss"
      >
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
