"use client";
// RESPONSIBILITY: Renders module-local payment-methods toast notifications so feedback is visible both standalone and inside ADMINLayout.
// DATA FLOW: useAdminNavigationLayoutToastStore -> z-50 live-region toast viewport with auto-dismiss and 44x44px close button.

import { useCallback, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, CheckCircle, Info, Mail, MessageCircle, X, XCircle } from 'lucide-react';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/state/useAdminBillingSubscriptionPaymentMethodsToastStore';
import type { AdminToastType } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/types/AdminBillingSubscriptionPaymentMethodsToastTypes';

const AUTO_DISMISS_MS = 4000;

const TOAST_ICON_CLASS: Record<AdminToastType, string> = {
  success: 'text-success-text',
  error: 'text-danger-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  whatsapp: 'text-success-text',
  email: 'text-info-text',
};

function ToastIcon({ type }: { type: AdminToastType }) {
  if (type === 'error') return <XCircle size={18} strokeWidth={2} aria-hidden="true" />;
  if (type === 'warning') return <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />;
  if (type === 'whatsapp') return <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />;
  if (type === 'email') return <Mail size={18} strokeWidth={2} aria-hidden="true" />;
  if (type === 'info') return <Info size={18} strokeWidth={2} aria-hidden="true" />;
  return <CheckCircle size={18} strokeWidth={2} aria-hidden="true" />;
}

export default function AdminBillingSubscriptionPaymentMethodsToastViewport() {
  const t = useTranslations('subscriptions.shared.toast');
  const toast = useAdminNavigationLayoutToastStore((state) => state.toast);
  const hideToast = useAdminNavigationLayoutToastStore((state) => state.hideToast);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    if (toast) hideToast(toast.id);
  }, [hideToast, toast]);

  useEffect(() => {
    if (!toast) return;
    timerRef.current = setTimeout(() => hideToast(toast.id), AUTO_DISMISS_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [hideToast, toast]);

  if (!toast) return null;
  const isUrgent = toast.type === 'error' || toast.type === 'warning';

  return (
    <div
      role={isUrgent ? 'alert' : 'status'}
      aria-live={isUrgent ? 'assertive' : 'polite'}
      aria-atomic="true"
      className="fixed bottom-4 end-4 z-50 flex items-center gap-3 w-full max-w-xs sm:max-w-sm p-4 rounded-xl border border-border bg-card text-text-primary shadow-dialog"
      data-testid="payment-methods-toast-viewport"
    >
      <div className={`shrink-0 ${TOAST_ICON_CLASS[toast.type] ?? TOAST_ICON_CLASS.info}`}>
        <ToastIcon type={toast.type} />
      </div>
      <p className="flex-1 text-sm font-medium break-words min-w-0">{toast.message}</p>
      <button
        type="button"
        onClick={dismiss}
        aria-label={t('dismiss')}
        className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center rounded-lg text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors motion-safe:duration-base"
        data-testid="payment-methods-toast-dismiss"
      >
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
