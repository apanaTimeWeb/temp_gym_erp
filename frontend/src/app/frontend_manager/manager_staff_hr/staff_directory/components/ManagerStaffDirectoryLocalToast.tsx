// RESPONSIBILITY: Presents and dismisses Staff Directory feedback without owning toast state or API behavior.
'use client';

import { X } from 'lucide-react';
import type { ManagerToastType } from '@/components/ui/manager_toast/ManagerToastTypes';

export interface ManagerStaffDirectoryToastValue {
  message: string;
  type: ManagerToastType;
}

export default function ManagerStaffDirectoryLocalToast({
  toast,
  onClose,
  dismissLabel,
}: {
  toast: ManagerStaffDirectoryToastValue | null;
  onClose: () => void;
  dismissLabel: string;
}) {
  if (!toast) return null;

  const toneClass = {
    success: 'border-success bg-success-bg text-success-text',
    error: 'border-danger bg-danger-bg text-danger-text',
    warning: 'border-warning bg-warning-bg text-warning-text',
    info: 'border-primary bg-primary-subtle text-primary-text',
  }[toast.type];

  return (
    <div
      className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${toneClass}`}
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      data-testid="manager_hr-staff-directory-toast"
    >
      <p className="min-w-0 flex-1">{toast.message}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label={dismissLabel}
        className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center rounded-md font-semibold cursor-pointer hover:opacity-80 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
