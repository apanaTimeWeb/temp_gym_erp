// RESPONSIBILITY: Provides the communications-compose page shell and mounts the campaign composer; it does not select recipients, validate campaign payloads, or send messages.
"use client";
import { useTranslations } from 'next-intl';
import ManagerCommunicationsCampaignsComposer from '@/app/frontend_manager/manager_communications/communications_compose/components/ManagerCommunicationsComposeComposer';

export default function CommunicationsComposeMain() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-pink-500/30 bg-card dark:bg-gradient-to-br dark:from-[#291326] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#EC4899] via-[#A855F7] to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">Compose Messages</h1>
        <p className="relative text-sm text-text-secondary mt-1">Create and send targeted WhatsApp or email campaigns to a selected member segment.</p>
      </div>
      <ManagerCommunicationsCampaignsComposer />
    </section>
  );
}
