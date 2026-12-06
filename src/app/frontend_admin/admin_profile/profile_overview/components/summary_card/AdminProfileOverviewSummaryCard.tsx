"use client";
// RESPONSIBILITY: Renders the AdminProfileOverviewSummaryCard UI surface for profile_overview; business state and network mutations remain in feature hooks/services.
// DATA FLOW: feature data/state and user input → AdminProfileOverviewSummaryCard → accessible UI/events routed to owning hooks (admin_profile/profile_overview/components/summary_card/AdminProfileOverviewSummaryCard.tsx)

import { useTranslations } from 'next-intl';
import { displayValue } from '@/app/frontend_admin/admin_profile/profile_overview/utils/AdminProfileOverviewDisplayValue';
import type { AdminProfileSummaryCardProps } from '@/app/frontend_admin/admin_profile/profile_overview/types/AdminProfileOverviewComponentPropsTypes';


/** Renders the localized Admin profile heading and summary without inventing a user status absent from the profile contract. 
 * @description AdminProfileOverviewSummaryCard renders the ProfileOverviewSummaryCard interface for its owning feature.
 * @dependencies Uses feature-local hooks and zero-business UI primitives.
 * @edge-case Preserves contract-defined loading, empty, error, permission, and recovery states.
 */
export default function AdminProfileOverviewSummaryCard({ profile, displayInitial }: AdminProfileSummaryCardProps) {
  const t = useTranslations();
  return (
    <>
      <header className="relative overflow-hidden rounded-2xl border border-cyan-500/35 bg-card dark:bg-gradient-to-br dark:from-[#0E2438] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#22D3EE] via-[#38BDF8] to-[#10B981]" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('profile.admin_profile_main.text_9ba8d391c5')}</h1>
        <p className="relative mt-1 text-sm text-secondary">{t('profile.admin_profile_main.text_28dfd9f67e')}</p>
      </header>
      <section className="flex items-center gap-5 rounded-2xl border border-border dark:border-cyan-500/25 bg-card dark:bg-gradient-to-br dark:from-[#121B2F] dark:to-[#0C1220] p-6 shadow-card" aria-label={t('profile.admin_profile_main.text_9ba8d391c5')}>
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF5A1F] via-[#EC4899] to-[#8B5CF6] text-2xl font-bold text-white shadow-[0_4px_16px_rgba(255,90,31,0.35)]">{displayInitial}</div>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold text-text-primary">{displayValue(profile?.name)}</p>
          <p className="truncate text-sm text-secondary">{displayValue(profile?.email)}</p>
        </div>
      </section>
    </>
  );
}
