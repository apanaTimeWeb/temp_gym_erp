"use client";
// RESPONSIBILITY: Renders the accessible Admin logout confirmation modal with semantic theme tokens and full localization.
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useAdminNavigationLayoutDialogAccessibility } from '@/app/frontend_admin/admin_navigation/hooks/useAdminNavigationLayoutDialogAccessibility';

interface AdminNavigationLayoutLogoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmLogout: () => void;
  initial: string;
  displayName: string;
  displayEmail: string;
  displayRole: string;
}

export default function AdminNavigationLayoutLogoutModal({
  isOpen,
  onClose,
  onConfirmLogout,
  initial,
  displayName,
  displayEmail,
  displayRole,
}: AdminNavigationLayoutLogoutModalProps) {
  const t = useTranslations();
  const dialogRef = useRef<HTMLDivElement>(null);

  useAdminNavigationLayoutDialogAccessibility({
    isOpen,
    containerRef: dialogRef,
    onClose,
  });

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-admin-dialog-overlay="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="fixed inset-0 bg-overlay-backdrop backdrop-blur-md motion-safe:transition-opacity" aria-hidden="true" />
      <div
        ref={dialogRef}
        data-admin-dialog="true"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-logout-title"
        aria-describedby="admin-logout-desc"
        className="relative z-10 my-auto w-full max-w-sm rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog focus:outline-none"
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-xl bg-danger-bg border border-border text-danger-text flex items-center justify-center mb-3 shadow-card">
            <LogOut size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <h2 id="admin-logout-title" className="text-text-primary text-lg font-bold text-center">
            {t('admin_navigation.AdminNavigationLayoutHeaderProfile.text_6e78c91f5a')}
          </h2>
          <p id="admin-logout-desc" className="text-secondary text-sm mt-1 text-center">
            {t('admin_navigation.AdminNavigationLayoutHeaderProfile.logoutConfirmMessage')}
          </p>
        </div>

        <div className="my-4 rounded-xl bg-surface-highlight border border-border p-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center text-sm font-bold shrink-0" aria-hidden="true">
            {initial}
          </div>
          <div className="text-start flex-1 min-w-0">
            <p className="text-xs font-semibold text-text-primary truncate">{displayName}</p>
            <p className="text-xs text-secondary truncate">{displayEmail || displayRole}</p>
          </div>
          <span className="text-xs font-bold uppercase text-warning-text bg-warning-bg border border-border rounded px-1.5 py-0.5 shrink-0">
            {displayRole}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            data-admin-dialog-cancel="true"
            onClick={onClose}
            className="min-h-11 min-w-11 border border-border rounded-xl px-4 py-2 text-sm font-medium text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('admin_navigation.AdminNavigationLayoutHeaderProfile.cancelLabel')}
          </button>
          <button
            type="button"
            onClick={onConfirmLogout}
            className="min-h-11 min-w-11 bg-danger text-on-danger rounded-xl px-4 py-2 text-sm font-semibold hover:opacity-90 motion-safe:transition-opacity cursor-pointer flex items-center gap-1.5 shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <LogOut size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('admin_navigation.AdminNavigationLayoutHeaderProfile.text_6e78c91f5a')}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
