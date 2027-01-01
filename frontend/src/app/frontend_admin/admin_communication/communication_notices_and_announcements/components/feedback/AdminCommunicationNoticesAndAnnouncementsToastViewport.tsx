"use client";
// RESPONSIBILITY: Renders module-local toast feedback subscribed to this submodule's isolated toast store.
// DATA FLOW: useAdminNavigationLayoutToastStore -> z-50 live-region toast viewport with auto-dismiss and 44x44px close button.

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, Mail, MessageCircle, X } from 'lucide-react';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/state/useAdminCommunicationNoticesAndAnnouncementsToastStore';
import type { AdminToastType } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/types/AdminCommunicationNoticesAndAnnouncementsToastTypes';

const AUTO_DISMISS_MS = 4000;

const TOAST_STYLES: Record<AdminToastType, string> = {
  success: 'bg-success-bg border-border text-success-text',
  error: 'bg-danger-bg border-border text-danger-text',
  warning: 'bg-warning-bg border-border text-warning-text',
  info: 'bg-info-bg border-border text-info-text',
  email: 'bg-info-bg border-border text-info-text',
  whatsapp: 'bg-success-bg border-border text-success-text',
};

export default function AdminCommunicationNoticesAndAnnouncementsToastViewport() {
  const t = useTranslations('admin_communication_notices_and_announcements');
  const toast = useAdminNavigationLayoutToastStore((state) => state.toast);
  const hideToast = useAdminNavigationLayoutToastStore((state) => state.hideToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => hideToast(toast.id), AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [toast, hideToast]);

  if (!toast) return null;

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
        ? AlertCircle
        : toast.type === 'warning'
          ? AlertTriangle
          : toast.type === 'email'
            ? Mail
            : toast.type === 'whatsapp'
              ? MessageCircle
              : Info;

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      data-testid="announcements-toast-viewport"
      className={`fixed bottom-4 end-4 z-50 flex items-center gap-3 w-full max-w-xs sm:max-w-sm p-4 rounded-xl border shadow-dialog ${TOAST_STYLES[toast.type]}`}
    >
      <Icon size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
      <p className="flex-1 text-sm font-medium break-words">{toast.message}</p>
      <button
        type="button"
        onClick={() => hideToast(toast.id)}
        aria-label={t('toast.dismiss')}
        data-testid="announcements-toast-dismiss"
        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shrink-0"
      >
        <X size={16} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
