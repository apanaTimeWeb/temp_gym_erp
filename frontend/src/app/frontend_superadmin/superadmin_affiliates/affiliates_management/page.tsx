// RESPONSIBILITY: Pure Server Component route entry for /frontend_superadmin/superadmin_affiliates/affiliates_management.
import { Suspense } from 'react';

import type { Metadata } from 'next';

import SuperadminAffiliatesManagementMain from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_main/SuperadminAffiliatesManagementMain';
import SuperadminAffiliatesManagementPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/SuperadminAffiliatesManagementPageSuspenseSkeleton';

export const metadata: Metadata = {
  title: 'Affiliate Management | Superadmin | GymSmart',
  description: 'Manage affiliates, referral tracking, commissions, and payout actions.',
};

/**
 * @description Server Component route entry wrapped in a layout-matched Suspense fallback.
 * @dependencies Uses only owning feature main component and loading skeleton.
 * @edge-case Streams immediate skeleton without blocking on client data queries.
 */
export default function SuperadminAffiliatesManagementPage() {
  return (
    <Suspense fallback={<SuperadminAffiliatesManagementPageSuspenseSkeleton />}>
      <SuperadminAffiliatesManagementMain />
    </Suspense>
  );
}
