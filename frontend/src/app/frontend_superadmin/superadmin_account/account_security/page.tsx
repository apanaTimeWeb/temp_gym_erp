// RESPONSIBILITY: Pure Server Component entry point for /frontend_superadmin/superadmin_account/account_security.
import { Suspense } from 'react';

import type { Metadata } from 'next';

import { SuperadminAccountSecurityMain } from '@/app/frontend_superadmin/superadmin_account/account_security/components/SuperadminAccountSecurityMain';
import SuperadminAccountSecurityPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_account/account_security/components/SuperadminAccountSecurityPageSuspenseSkeleton';

export const metadata: Metadata = {
  title: 'Account Security | Superadmin | GymSmart',
  description: 'Manage your superadmin password and two-factor authentication settings.',
};

/**
 * @description Server Component route entry for the Superadmin account_security leaf.
 * @dependencies Renders SuperadminAccountSecurityMain wrapped in a layout-matched Suspense fallback.
 * @edge-case Streams non-blocking skeleton immediately while client security status hydrates.
 */
export default function SuperadminAccountSecurityPage() {
  return (
    <Suspense fallback={<SuperadminAccountSecurityPageSuspenseSkeleton />}>
      <SuperadminAccountSecurityMain />
    </Suspense>
  );
}
