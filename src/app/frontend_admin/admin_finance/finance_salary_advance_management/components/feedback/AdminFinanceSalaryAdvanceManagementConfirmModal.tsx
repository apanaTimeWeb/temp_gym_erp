"use client";
// RESPONSIBILITY: Renders the shared Admin confirmation dialog, including mandatory typed confirmation for destructive actions.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_navigation/components/feedback/AdminNavigationLayoutConfirmModal.tsx)

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { AdminConfirmModalProps } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/types/AdminFinanceSalaryAdvanceManagementConfirmModalTypes';

/**
 * AdminNavigationLayoutConfirmModal renders the admin confirm modal UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default function AdminNavigationLayoutConfirmModal({ isOpen, title, message, onConfirm, onCancel, confirmText, cancelText, type = 'danger', requireTyping = false, confirmationPhrase = 'CONFIRM' }: AdminConfirmModalProps) {
  const t = useTranslations();
  const resolvedConfirmText = confirmText ?? t('admin_layout.AdminNavigationLayoutConfirmModal.defaultConfirm');
  const resolvedCancelText = cancelText ?? t('admin_layout.AdminNavigationLayoutConfirmModal.defaultCancel');

  const [typedValue, setTypedValue] = useState('');
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const dialogRef = useRef<HTMLDivElement>(null);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) setTypedValue('');
  }

  // EFFECT: Focus the dialog container on open and support Escape key dismissal.
  useEffect(() => {
    if (!isOpen) return;
    dialogRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;
  const canConfirm = !requireTyping || typedValue.trim().toUpperCase() === confirmationPhrase.toUpperCase();
  return <div data-admin-dialog-overlay="true" className="fixed inset-0 z-40 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-base overflow-y-auto" role="presentation" data-testid="admin_navigation-admin-confirm-modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
    <div ref={dialogRef} data-admin-dialog="true" tabIndex={-1} className="my-auto bg-overlay backdrop-blur-xl rounded-2xl shadow-dialog border border-border w-full max-w-md max-h-dialog-desktop flex flex-col overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="admin-confirm-title" aria-describedby="admin-confirm-message" data-testid="admin_navigation-admin-confirm-modal-open">
      <div className="p-6 overflow-y-auto custom-scrollbar">
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${type === 'danger' ? 'bg-danger text-on-danger' : type === 'warning' ? 'bg-warning-bg text-warning-text' : 'bg-info text-on-info'}`} data-testid="admin_navigation-adminfeedback-status-1"><AlertTriangle size={18} aria-hidden="true" strokeWidth={2}/></div>
          <div className="min-w-0"><h3 id="admin-confirm-title" className="text-lg font-bold text-text-primary">{title}</h3><p id="admin-confirm-message" className="text-sm text-secondary mt-1 leading-relaxed">{message}</p></div>
        </div>
        {requireTyping && <div className="mt-5"><label htmlFor="admin-confirm-input" className="text-xs font-semibold text-secondary">{t('admin_layout.AdminNavigationLayoutConfirmModal.text_3deb745651')}{confirmationPhrase} {t('admin_layout.AdminNavigationLayoutConfirmModal.text_1c6b376132')}</label><input id="admin-confirm-input" value={typedValue} onChange={(event) => setTypedValue(event.target.value)} autoComplete="off" className="mt-2 w-full px-3 py-2.5 bg-input border border-border rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ease-in-out min-h-11" aria-label={t('AdminNavigationLayoutConfirmModal.auto_typeToConfirm', { phrase: confirmationPhrase })}  data-testid="admin_navigation-admin-confirm-modal-back"/></div>}
        <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6"><button type="button" onClick={onCancel} className="min-h-11 flex-1 py-2.5 border border-border rounded-xl text-sm font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:duration-base ease-in-out focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95" data-admin-dialog-cancel="true" data-testid="admin_navigation-admin-confirm-modal-cancel">{resolvedCancelText}</button><button type="button" onClick={onConfirm} disabled={!canConfirm} className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:duration-base ease-in-out min-w-11 motion-safe:active:scale-95 min-h-11 flex-1 py-2.5 rounded-xl text-sm font-semibold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed ${type === 'danger' ? 'bg-danger text-on-danger' : type === 'warning' ? 'bg-warning-bg text-warning-text' : 'bg-info text-on-info'}`} data-testid="admin_navigation-admin-confirm-modal-back-2">{resolvedConfirmText}</button></div>
      </div>
    </div>
  </div>;
}
