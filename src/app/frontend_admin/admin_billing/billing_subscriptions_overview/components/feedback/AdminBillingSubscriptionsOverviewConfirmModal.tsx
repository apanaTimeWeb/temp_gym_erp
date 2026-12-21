"use client";
// RESPONSIBILITY: Renders the shared Admin confirmation dialog, including mandatory typed confirmation for destructive actions.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary

import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { AdminConfirmModalProps } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/types/AdminBillingSubscriptionsOverviewConfirmModalTypes';

function AdminBillingSubscriptionsConfirmModalContent({
  title,
  message,
  onConfirm,
  onCancel,
  confirmText,
  cancelText,
  type = 'danger',
  requireTyping = false,
  confirmationPhrase = 'CONFIRM',
}: Omit<AdminConfirmModalProps, 'isOpen'>) {
  const t = useTranslations();
  const resolvedConfirmText = confirmText ?? t('subscriptions.AdminSubscriptionDialog.confirm');
  const resolvedCancelText = cancelText ?? t('subscriptions.AdminSubscriptionDialog.cancel');

  const [typedValue, setTypedValue] = useState('');
  const id = useId();
  const titleId = `${id}-title`;
  const messageId = `${id}-message`;
  const inputId = `${id}-input`;
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const initialControl = dialog?.querySelector<HTMLElement>(`[id="${inputId}"]`);
    (initialControl ?? dialog)?.focus();
    const onDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      } else if (event.key === 'Tab' && dialog) {
        const controls = Array.from(dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        )).filter((element) => element.getClientRects().length > 0);
        if (!controls.length) { event.preventDefault(); dialog.focus(); return; }
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (!dialog.contains(document.activeElement) && document.activeElement !== dialog) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        } else if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', onDialogKeyDown);
    return () => {
      document.removeEventListener('keydown', onDialogKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [onCancel, inputId]);

  const canConfirm = !requireTyping || (confirmationPhrase.trim().length > 0 && typedValue.trim().toUpperCase() === confirmationPhrase.trim().toUpperCase());

  return (
    <div
      data-admin-dialog-overlay="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 motion-safe:transition-opacity motion-safe:duration-base overflow-y-auto"
      role="presentation"
      data-testid="admin_navigation-admin-confirm-modal-overlay"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}
    >
      <div
        ref={dialogRef}
        data-admin-dialog="true"
        tabIndex={-1}
        className="my-auto bg-overlay backdrop-blur-xl rounded-2xl shadow-dialog border border-border w-full max-w-md max-h-dialog-mobile md:max-h-dialog-desktop flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        data-testid="admin_navigation-admin-confirm-modal-open"
      >
        <div className="p-6 overflow-y-auto custom-scrollbar">
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${type === 'danger' ? 'bg-danger text-on-danger' : type === 'warning' ? 'bg-warning-bg text-warning-text' : 'bg-info text-on-info'}`}
              data-testid="admin_navigation-adminfeedback-status-1"
            >
              <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-bold text-text-primary">{title}</h2>
              <p id={messageId} className="text-sm text-secondary mt-1 leading-relaxed">{message}</p>
            </div>
          </div>
          {requireTyping && (
            <div className="mt-5">
              <label htmlFor={inputId} className="text-xs font-semibold text-secondary">
                {t('subscriptions.AdminSubscriptionDialog.typeToConfirm', { phrase: confirmationPhrase })}
              </label>
              <input
                id={inputId}
                value={typedValue}
                onChange={(event) => setTypedValue(event.target.value)}
                autoComplete="off"
                className="mt-2 w-full px-3 py-2.5 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ease-in-out min-h-11"
                aria-label={t('subscriptions.AdminSubscriptionDialog.typeToConfirm', { phrase: confirmationPhrase })}
                data-testid="admin_navigation-admin-confirm-modal-back"
              />
            </div>
          )}
          <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-11 min-w-11 flex-1 py-2.5 border border-border rounded-xl text-sm font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95"
              data-admin-dialog-cancel="true"
              data-testid="admin_navigation-admin-confirm-modal-cancel"
            >
              {resolvedCancelText}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={!canConfirm}
              className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:duration-base ease-in-out min-w-11 motion-safe:active:scale-95 min-h-11 flex-1 py-2.5 rounded-xl text-sm font-semibold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed ${type === 'danger' ? 'bg-danger text-on-danger' : type === 'warning' ? 'bg-warning-bg text-warning-text border border-border' : 'bg-info text-on-info'}`}
              data-testid="admin_navigation-admin-confirm-modal-back-2"
            >
              {resolvedConfirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminNavigationLayoutConfirmModal({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText,
  cancelText,
  type,
  requireTyping,
  confirmationPhrase,
}: AdminConfirmModalProps) {
  if (!isOpen) return null;
  return (
    <AdminBillingSubscriptionsConfirmModalContent
      title={title}
      message={message}
      onConfirm={onConfirm}
      onCancel={onCancel}
      confirmText={confirmText}
      cancelText={cancelText}
      type={type}
      requireTyping={requireTyping}
      confirmationPhrase={confirmationPhrase}
    />
  );
}
