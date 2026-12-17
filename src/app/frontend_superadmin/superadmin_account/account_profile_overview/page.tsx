// RESPONSIBILITY: Pure Server Component entry point for /frontend_superadmin/superadmin_account/account_profile_overview.
import { Suspense } from 'react';

import type { Metadata } from 'next';

import SuperadminAccountProfileOverviewPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/components/SuperadminAccountProfileOverviewPageSuspenseSkeleton';
import SuperadminAccountProfileOverviewMain from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/components/profile_overview_main/SuperadminAccountProfileOverviewMain';

export const metadata: Metadata = {
  title: 'My Profile | Superadmin | GymSmart',
  description: 'Manage your superadmin account settings and data export preferences.',
};

/**
 * @description Server Component route entry for the Superadmin profile overview leaf.
 * @dependencies Renders SuperadminAccountProfileOverviewMain wrapped in a layout-matched Suspense fallback.
 * @edge-case Streams non-blocking skeleton immediately while client profile query hydrates.
 */
export default function SuperadminAccountProfileOverviewPage() {
  return (
    <Suspense fallback={<SuperadminAccountProfileOverviewPageSuspenseSkeleton />}>
      <SuperadminAccountProfileOverviewMain />
    </Suspense>
  );
}
