// RESPONSIBILITY: Renders Superadmin Affiliates Payout History Main using its declared props and feature-local hooks.
'use client';
import { useTranslations } from 'next-intl';

import PayoutHistory from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/components/SuperadminAffiliatesPayoutHistoryTable';
import { useSuperadminAffiliatesPayoutHistoryPage } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/hooks/useSuperadminAffiliatesPayoutHistoryPage';

export function SuperadminAffiliatesPayoutHistoryMain() {
  const t = useTranslations('superadmin_affiliates');
  const query = useSuperadminAffiliatesPayoutHistoryPage();
  return (
    <section className="space-y-5">
      <header className="relative overflow-hidden rounded-2xl border border-teal-500/35 bg-card dark:bg-gradient-to-br dark:from-[#0C2722] dark:via-[#12192B] dark:to-[#0C1322] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#2DD4BF] via-[#10B981] to-[#38BDF8]" />
        <h1 className="superadmin-page-title text-text-primary">{t('ui.payout_history_625c04c')}</h1>
      </header>
      <PayoutHistory payouts={query.data ?? []} isPending={query.isPending} isError={query.isError} onRetry={() => void query.refetch()} />
    </section>
  );
}
