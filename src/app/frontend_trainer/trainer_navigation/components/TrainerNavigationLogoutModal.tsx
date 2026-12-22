"use client";
// RESPONSIBILITY: Renders the accessible Trainer logout confirmation portal dialog with focus trapping.
import { useRef } from 'react';
import { createPortal } from 'react-dom';

import { LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useTrainerNavigationDialogFocusTrap } from '@/app/frontend_trainer/trainer_navigation/hooks/useTrainerNavigationDialogFocusTrap';

interface TrainerNavigationLogoutModalProps {
  isOpen: boolean;
  displayUserName: string;
  displayUserEmail: string;
  displayUserRole: string;
  onCancel: () => void;
  onConfirm: () => void;
}

function TrainerNavigationLogoutDialog({
  displayUserName,
  displayUserEmail,
  displayUserRole,
  onCancel,
  onConfirm,
}: Omit<TrainerNavigationLogoutModalProps, 'isOpen'>) {
  const t = useTranslations('TRAINER_SHELL');
  const dialogRef = useRef<HTMLDivElement>(null);

  useTrainerNavigationDialogFocusTrap({
    isOpen: true,
    dialogRef,
    onEscape: onCancel,
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="trainer-logout-title"
      aria-describedby="trainer-logout-desc"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      data-testid="trainer-logout-overlay"
    >
      <div
        className="fixed inset-0 bg-overlay-backdrop backdrop-blur-md motion-safe:transition-opacity"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative z-10 w-full max-w-sm rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog focus:outline-none"
        data-testid="trainer-logout-modal"
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-xl bg-danger-bg border border-border text-danger-text flex items-center justify-center mb-3 shadow-card">
            <LogOut size={22} strokeWidth={2.2} aria-hidden="true" />
          </div>
          <h2 id="trainer-logout-title" className="text-text-primary text-lg font-bold text-center">
            {t('TEXT_LOG_OUT')}
          </h2>
          <p id="trainer-logout-desc" className="text-text-secondary text-sm mt-1 text-center">
            {t('TEXT_LOGOUT_CONFIRM_MESSAGE')}
          </p>
        </div>

        <div className="my-4 rounded-xl bg-card border border-border p-3 flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center text-sm font-bold shrink-0"
            aria-hidden="true"
          >
            {displayUserName.charAt(0).toUpperCase()}
          </div>
          <div className="text-start flex-1 min-w-0">
            <p className="text-xs font-semibold text-text-primary truncate">{displayUserName}</p>
            <p className="text-xs text-text-secondary truncate">{displayUserEmail || displayUserRole}</p>
          </div>
          <span className="text-xs font-bold uppercase text-primary-text bg-primary-subtle border border-border rounded px-1.5 py-0.5 shrink-0">
            {displayUserRole}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            data-testid="trainer-logout-cancel"
            onClick={onCancel}
            className="min-h-11 border border-border rounded-xl px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('TEXT_CANCEL')}
          </button>
          <button
            type="button"
            data-testid="trainer-logout-confirm"
            onClick={onConfirm}
            className="min-h-11 bg-danger text-on-danger rounded-xl px-4 py-2 text-sm font-semibold hover:opacity-90 motion-safe:transition-colors cursor-pointer flex items-center gap-1.5 shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <LogOut size={14} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_LOG_OUT')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Portal wrapper for the Trainer logout confirmation modal.
 */
export default function TrainerNavigationLogoutModal({
  isOpen,
  ...dialogProps
}: TrainerNavigationLogoutModalProps) {
  if (!isOpen || typeof document === 'undefined') return null;
  return createPortal(<TrainerNavigationLogoutDialog {...dialogProps} />, document.body);
}
