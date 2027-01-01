// RESPONSIBILITY: Pure Server Component entry point for /frontend_superadmin/superadmin_team/team_management.
import { Suspense } from 'react';

import type { Metadata } from 'next';

import SuperadminTeamManagementPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_team/team_management/components/SuperadminTeamManagementPageSuspenseSkeleton';
import SuperadminTeamMain from '@/app/frontend_superadmin/superadmin_team/team_management/components/team_management_main/SuperadminTeamManagementMain';

export const metadata: Metadata = {
  title: 'Platform Team | Superadmin | GymSmart',
  description: 'Review internal platform operators, role groups, and alert preferences.',
};

/**
 * @description Server Component route entry for the Superadmin team_management leaf.
 * @dependencies Renders SuperadminTeamMain wrapped in a layout-matched Suspense fallback.
 * @edge-cases Streams non-blocking skeleton immediately while client team query hydrates.
 */
export default function SuperadminTeamPage() {
  return (
    <Suspense fallback={<SuperadminTeamManagementPageSuspenseSkeleton />}>
      <SuperadminTeamMain />
    </Suspense>
  );
}
