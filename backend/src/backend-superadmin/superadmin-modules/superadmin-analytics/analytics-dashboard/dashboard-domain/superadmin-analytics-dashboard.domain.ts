// RESPONSIBILITY: Pure framework-free domain snapshot for Superadmin revenue analytics (Rule 89).
// FLOW: Mapper converts raw SQL summaries into AnalyticsDashboardDomainModel -> wire DTO.

import type {
  AnalyticsMonthlyWirePoint,
  AnalyticsPlanRevenueWirePoint,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-types/superadmin-analytics-dashboard.types';

/** Pure domain snapshot capturing minor-unit KPIs and time series without ORM/Express coupling. */
export interface AnalyticsDashboardDomainModel {
  readonly currency: string;
  readonly mrrMinor: number;
  readonly arrMinor: number;
  readonly arpuMinor: number;
  readonly ltvMinor: number;
  readonly cacMinor: number;
  readonly activeTenants: number;
  readonly cancellationRate: number;
  readonly mrrDeltaPercent: number;
  readonly arrDeltaPercent: number;
  readonly cancellationDeltaPercent: number;
  readonly monthly: readonly AnalyticsMonthlyWirePoint[];
  readonly planRevenue: readonly AnalyticsPlanRevenueWirePoint[];
}
