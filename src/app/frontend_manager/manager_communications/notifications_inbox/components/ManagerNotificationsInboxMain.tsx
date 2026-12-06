// RESPONSIBILITY: Renders ManagerNotificationsInboxMain's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
"use client";
import { useTranslations } from 'next-intl';

import { ManagerNotificationsInboxContent } from '@/app/frontend_manager/manager_communications/notifications_inbox/components/ManagerNotificationsInboxContent';

/** @description Orchestrator for the Notifications module. @dependencies Local dependencies are owned by this feature module (1 documented module/import dependencies).. @edge-case Preserves the documented interaction and boundary states. */
export default function ManagerNotificationsInboxMain() {
  const t = useTranslations('MANAGER_NOTIFICATIONS_INBOX');
  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-card dark:bg-gradient-to-br dark:from-[#1B2338] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#38BDF8] via-[#F59E0B] to-[#10B981]" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('COPY_NOTIFICATIONS')}</h1>
      </div>
      <ManagerNotificationsInboxContent />
    </section>
  );
}
