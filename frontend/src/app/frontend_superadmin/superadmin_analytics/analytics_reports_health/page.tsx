// RESPONSIBILITY: Server route entry for analytics_reports_health with static Metadata and Suspense boundary.
import { Suspense } from 'react';

import type { Metadata } from 'next';

import { SuperadminAnalyticsReportsHealthMain } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/SuperadminAnalyticsReportsHealthMain';
import SuperadminAnalyticsReportsHealthPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/components/SuperadminAnalyticsReportsHealthPageSuspenseSkeleton';

export const metadata: Metadata = {
  title: 'Tenant Health Reports | Superadmin',
  description: 'Tenant health scores, member activity, payment standing, and support load analytics.',
};

export default function Page() {
  return (
    <Suspense fallback={<SuperadminAnalyticsReportsHealthPageSuspenseSkeleton />}>
      <SuperadminAnalyticsReportsHealthMain />
    </Suspense>
  );
}
