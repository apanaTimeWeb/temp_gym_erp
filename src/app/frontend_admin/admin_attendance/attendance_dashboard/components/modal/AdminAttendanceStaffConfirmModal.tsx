"use client";
// RESPONSIBILITY: Accessible double-verification confirmation dialog for staff attendance punch adjustments.
// DATA FLOW: pending confirmation state → AdminAttendanceStaffConfirmModal → confirm/cancel callbacks.

import { AlertTriangle, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';

interface AdminAttendanceStaffConfirmModalProps {
  isOpen: boolean;
  staffName: string;
  isSubmitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * @description Renders an accessible double-verification confirmation modal before applying punch adjustments.
 * @dependencies Consumes next-intl translations and lucide-react icons with full semantic token compliance.
 * @edge-case Traps Escape key cancel and blocks dismiss while the server mutation is pending.
 */
export default function AdminAttendanceStaffConfirmModal({
  isOpen,
  staffName,
  isSubmitting,
  onConfirm,
  onCancel,
}: AdminAttendanceStaffConfirmModalProps) {
  const t = useTranslations();
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  // EFFECT: Focus the primary confirmation button when dialog opens and handle Escape dismissal.
  useEffect(() => {
    if (!isOpen) return;
    confirmButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        event.preventDefault();
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-confirm-adjust-title"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-overlay-backdrop"
      data-testid="admin_attendance_dashboard-confirm-dialog"
    >
      <div className="bg-overlay w-full max-w-md rounded-2xl border border-border shadow-dialog p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-warning-bg text-warning-text flex items-center justify-center shrink-0">
            <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 id="staff-confirm-adjust-title" className="text-section-title font-bold text-text-primary">
              {t('attendance.staff.confirm.title')}
            </h3>
            <p className="text-sm text-secondary mt-1">
              {t('attendance.staff.confirm.description', { name: staffName })}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2 border-t border-border">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="min-h-11 px-4 py-2 rounded-xl border border-border-input bg-card hover:bg-surface-hover text-text-primary text-sm font-semibold motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
          >
            {t('attendance.staff.modal.cancel')}
          </button>
          <button
            ref={confirmButtonRef}
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            data-testid="admin_attendance_dashboard-confirm-submit"
            className="min-h-11 min-w-36 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-card motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60"
          >
            {isSubmitting ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : null}
            <span>{t('attendance.staff.confirm.action')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
