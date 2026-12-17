// RESPONSIBILITY: Pure Server Component route entry for /frontend_superadmin/superadmin_analytics/analytics_reports_cancellations.
import { Suspense } from 'react';

import type { Metadata } from 'next';

import { SuperadminAnalyticsReportsCancellationsMain } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/components/SuperadminAnalyticsReportsCancellationsMain';
import SuperadminAnalyticsReportsCancellationsPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/components/SuperadminAnalyticsReportsCancellationsPageSuspenseSkeleton';

export const metadata: Metadata = {
  title: 'Cancellations Report | Superadmin | GymSmart',
  description: 'Analyze churn reasons, lost monthly recurring revenue, and tenant cancellation history.',
};

/** Streams immediate layout skeleton while client cancellations filters and report hydrate. */
export default function Page() {
  return (
    <Suspense fallback={<SuperadminAnalyticsReportsCancellationsPageSuspenseSkeleton />}>
      <SuperadminAnalyticsReportsCancellationsMain />
    </Suspense>
  );
}
