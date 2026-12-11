// RESPONSIBILITY: Provides the communications-automations page shell and mounts its automation view; it does not own automation transport, scheduling rules, or mutation policy.
"use client";
import { useTranslations } from 'next-intl';
import ManagerCommunicationsCampaignsAutomations from '@/app/frontend_manager/manager_communications/communications_automations/components/ManagerCommunicationsAutomationsAutomations';

export default function CommunicationsAutomationsMain() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  return (
    <section className="min-h-full p-4 sm:p-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-sky-500/30 bg-card dark:bg-gradient-to-br dark:from-[#0E2438] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#38BDF8] via-[#EC4899] to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">Communication Automations</h1>
        <p className="relative text-sm text-text-secondary mt-1">Inspect and update the manager&apos;s communication automation rules.</p>
      </div>
      <ManagerCommunicationsCampaignsAutomations />
    </section>
  );
}
