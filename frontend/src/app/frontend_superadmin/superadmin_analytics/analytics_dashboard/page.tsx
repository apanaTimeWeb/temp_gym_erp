// RESPONSIBILITY: Pure Server Component route entry for /frontend_superadmin/superadmin_analytics/analytics_dashboard.
import { Suspense } from 'react';

import type { Metadata } from 'next';

import SuperadminAnalyticsDashboardMain from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/analytics_dashboard_main/SuperadminAnalyticsDashboardMain';
import SuperadminAnalyticsDashboardPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/components/SuperadminAnalyticsDashboardPageSuspenseSkeleton';

export const metadata: Metadata = {
  title: 'Revenue Analytics | Superadmin | GymSmart',
  description: 'Review platform MRR, ARR, churn rates, tenant growth, LTV, and CAC trends.',
};

/**
 * @description Renders the analytics_dashboard page inside its route Suspense boundary.
 * @dependencies Uses only SuperadminAnalyticsDashboardMain and PageSuspenseSkeleton.
 * @edge-case Streams skeleton immediately while client analytics queries hydrate.
 */
export default function SuperadminAnalyticsDashboardPage() {
  return (
    <Suspense fallback={<SuperadminAnalyticsDashboardPageSuspenseSkeleton />}>
      <SuperadminAnalyticsDashboardMain />
    </Suspense>
  );
}
