// RESPONSIBILITY: Pure Server Component entry point for /frontend_superadmin/superadmin_affiliates/affiliates_payout_history.
import { Suspense } from 'react';

import type { Metadata } from 'next';

import { SuperadminAffiliatesPayoutHistoryMain } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/components/SuperadminAffiliatesPayoutHistoryMain';
import SuperadminAffiliatesPayoutHistoryPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/components/SuperadminAffiliatesPayoutHistoryPageSuspenseSkeleton';

export const metadata: Metadata = {
  title: 'Affiliates Payout History | Superadmin | GymSmart',
  description: 'Audit commission payouts, payment methods, reference IDs, and settlement statuses.',
};

/**
 * @description Streams layout-matched loading skeleton while payout history hydrates on the client.
 * @dependencies Uses SuperadminAffiliatesPayoutHistoryMain and PageSuspenseSkeleton.
 * @edge-case Prevents blocking SSR render on dynamic URL search/filter state.
 */
export default function Page() {
  return (
    <Suspense fallback={<SuperadminAffiliatesPayoutHistoryPageSuspenseSkeleton />}>
      <SuperadminAffiliatesPayoutHistoryMain />
    </Suspense>
  );
}
