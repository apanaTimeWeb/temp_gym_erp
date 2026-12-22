// RESPONSIBILITY: Prop contracts for SuperadminAnalyticsReportsCancellationsPanel.
import type { CancellationsRecord } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/types/superadmin_analytics_reports_cancellations.types';

export interface SuperadminAnalyticsReportsCancellationsTabProps {
  cancellationsData: CancellationsRecord[];
  totalCancelledRevenue: number;
  avgDaysActive: number;
  currency?: string;
  isFiltered?: boolean;
  onClearFilters?: () => void;
}
