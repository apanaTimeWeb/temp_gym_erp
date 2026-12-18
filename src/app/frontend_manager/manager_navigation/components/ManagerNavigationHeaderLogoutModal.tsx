// RESPONSIBILITY: Renders the accessible Manager session logout confirmation dialog via a document portal.
'use client';

import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';

interface ManagerNavigationHeaderLogoutModalProps {
  isOpen: boolean;
  displayUserName: string;
  displayUserEmail: string;
  displayUserRole: string;
  onClose: () => void;
  onConfirmLogout: () => void;
}

export default function ManagerNavigationHeaderLogoutModal({
  isOpen,
  displayUserName,
  displayUserEmail,
  displayUserRole,
  onClose,
  onConfirmLogout,
}: ManagerNavigationHeaderLogoutModalProps) {
  const t = useTranslations('MANAGER_SHELL');
  const logoutDialogRef = useRef<HTMLDivElement>(null);

  useManagerInfrastructureDialogFocusTrap({
    dialogRef: logoutDialogRef,
    isOpen,
    onClose,
  });

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div className="manager-logout-overlay fixed inset-0 z-30 flex items-center justify-center overflow-y-auto p-4">
      <div
        className="fixed inset-0 bg-overlay-backdrop backdrop-blur-md motion-safe:transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={logoutDialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-logout-title"
        aria-describedby="manager-logout-desc"
        className="manager-logout-panel relative z-10 my-auto w-full max-w-sm rounded-2xl border border-danger/30 bg-overlay p-6 text-text-primary shadow-dialog focus:outline-none"
      >
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-danger/30 bg-danger-bg text-danger-text shadow-card" aria-hidden="true">
            <LogOut size={22} strokeWidth={2.2} />
          </div>
          <h2 id="manager-logout-title" className="text-center text-lg font-bold text-text-primary">{t('COPY_LOG_OUT')}</h2>
          <p id="manager-logout-desc" className="mt-1 text-center text-sm text-text-secondary">
            {t('TEXT_LOGOUT_CONFIRM_DESC')}
          </p>
        </div>

        <div className="my-4 flex items-center gap-3 rounded-xl border border-border bg-card p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-on-primary" aria-hidden="true">
            {displayUserName.charAt(0).toUpperCase() || 'M'}
          </div>
          <div className="min-w-0 flex-1 text-start">
            <p className="truncate text-xs font-semibold text-text-primary">{displayUserName}</p>
            <p className="truncate text-[11px] text-text-secondary">{displayUserEmail || displayUserRole}</p>
          </div>
          <span className="shrink-0 rounded border border-warning/30 bg-warning-bg px-1.5 py-0.5 text-[10px] font-bold uppercase text-warning-text">
            {displayUserRole}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-border px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('TEXT_CANCEL')}
          </button>
          <button
            type="button"
            onClick={onConfirmLogout}
            className="min-h-11 flex items-center gap-1.5 rounded-xl bg-danger px-4 py-2 text-sm font-semibold text-on-danger shadow-card hover:opacity-90 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <LogOut size={14} strokeWidth={2} aria-hidden="true" />
            <span>{t('COPY_LOG_OUT')}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
