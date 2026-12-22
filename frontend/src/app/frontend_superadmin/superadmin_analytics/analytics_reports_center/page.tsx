// RESPONSIBILITY: Server route entry for analytics_reports_center with static metadata and Suspense boundary.
import { Suspense } from 'react';

import type { Metadata } from 'next';

import SuperadminAnalyticsReportsMain from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/reports_center_main/SuperadminAnalyticsReportsCenterMain';
import SuperadminPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/components/SuperadminAnalyticsReportsCenterPageSuspenseSkeleton';

export const metadata: Metadata = {
  title: 'Reports & Exports | Superadmin',
  description: 'Revenue reports, cancellation projections, tenant health summary, and asynchronous data export.',
};

/**
 * Renders the Reports Center Server Component entry with Suspense fallback.
 */
export default function ReportsPage() {
  return (
    <Suspense fallback={<SuperadminPageSuspenseSkeleton />}>
      <SuperadminAnalyticsReportsMain />
    </Suspense>
  );
}
