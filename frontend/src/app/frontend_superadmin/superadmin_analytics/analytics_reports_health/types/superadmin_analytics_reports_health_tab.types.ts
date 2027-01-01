import type { TenantHealthScore } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/types/superadmin_analytics_reports_health.types';

export interface SuperadminAnalyticsReportsHealthTabProps {
  sortedHealthData: TenantHealthScore[];
}

export interface SuperadminAnalyticsReportsHealthRowProps {
  row: TenantHealthScore;
  locale: string;
}
