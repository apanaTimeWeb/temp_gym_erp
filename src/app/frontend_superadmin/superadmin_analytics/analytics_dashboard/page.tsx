// RESPONSIBILITY: Renders the analytics_dashboard route entry and its route-level suspense fallback.
import { Suspense } from 'react';

import SuperadminAnalyticsDashboardMain from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/analytics_dashboard_main/SuperadminAnalyticsDashboardMain';
import SuperadminAnalyticsDashboardPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/SuperadminAnalyticsDashboardPageSuspenseSkeleton';

/**
 * @description Renders the analytics_dashboard page inside the module suspense boundary.
 * @dependencies Uses only the feature Main component and the feature-owned route loading skeleton.
 * @edge-case Keeps the route usable while client-side query hooks hydrate.
 */
export default function SuperadminAnalyticsDashboardPage() {
  return (
    <Suspense fallback={<SuperadminAnalyticsDashboardPageSuspenseSkeleton />}>
      <SuperadminAnalyticsDashboardMain />
    </Suspense>
  );
}
