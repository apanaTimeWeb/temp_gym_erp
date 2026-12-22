// RESPONSIBILITY: Renders/orchestrates page within its owning Superadmin feature module; no direct backend implementation.
import { Suspense } from 'react';

import SuperadminDashboardOverviewMain from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/dashboard_overview_main/SuperadminDashboardOverviewMain';
import { SuperadminDashboardOverviewErrorBoundary } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewErrorBoundary';
import SuperadminDashboardOverviewPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewPageSuspenseSkeleton';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dashboard Overview | Superadmin',
  description: 'Monitor SaaS KPIs, revenue growth trends, and recent tenant onboardings.',
};


// RESPONSIBILITY: Server Component entry point for the Dashboard Overview page. Delegates rendering to SuperadminDashboardOverviewMain.


/**
 * @description Server Component entry point for the Dashboard Overview page. Delegates rendering to SuperadminDashboardOverviewMain.
 * @dependencies Consumes the owning feature contract and approved global zero-business UI/infrastructure only.
 * @edge-case Preserves documented loading, empty, error, retry, keyboard, responsive, and repeated-action behavior where applicable.
 */
export default function SuperadminDashboardOverviewPage() {
    return (<SuperadminDashboardOverviewErrorBoundary>
      <Suspense fallback={<SuperadminDashboardOverviewPageSuspenseSkeleton />}>
        <SuperadminDashboardOverviewMain />
      </Suspense>
    </SuperadminDashboardOverviewErrorBoundary>);
}
