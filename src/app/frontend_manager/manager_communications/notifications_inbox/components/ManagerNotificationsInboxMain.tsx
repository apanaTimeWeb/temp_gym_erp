// RESPONSIBILITY: Renders ManagerNotificationsInboxMain's feature UI and orchestrates presentation through module-owned hooks; it does not own API transport or business rules.
'use client';
import { useTranslations } from 'next-intl';

import { ManagerNotificationsInboxContent } from '@/app/frontend_manager/manager_communications/notifications_inbox/components/ManagerNotificationsInboxContent';

/** @description Orchestrator for the Notifications module. @dependencies Local ManagerNotificationsInboxContent and notifications translations. @edge-case Preserves accessible heading landmark and semantic token surface styling. */
export default function ManagerNotificationsInboxMain() {
  const t = useTranslations('MANAGER_NOTIFICATIONS_INBOX');
  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5 bg-page text-text-primary">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-info via-warning to-success" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('COPY_NOTIFICATIONS')}</h1>
        <p className="relative text-sm text-text-secondary mt-1">{t('COPY_SYSTEM_ALERTS_MEMBER_EXPIRY_WARNINGS_PAYMENT_REMINDERS')}</p>
      </div>
      <ManagerNotificationsInboxContent />
    </section>
  );
}
