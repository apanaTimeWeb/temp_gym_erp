// RESPONSIBILITY: Local TypeScript wire, SQL row, and date-window interfaces for analytics-dashboard (Rule 4).
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController (matches AnalyticsApiDataSchema 1:1).

/** Aggregated revenue KPI metrics matching frontend RevenueMetrics schema 1:1. */
export interface AnalyticsMetricsWire {
  readonly mrr: number;
  readonly arr: number;
  readonly cancellationRate: number;
  readonly ltv: number;
  readonly cac: number;
  readonly currency: string;
  readonly activeTenants: number;
  readonly arpu: number;
  readonly mrrDeltaPercent: number;
  readonly arrDeltaPercent: number;
  readonly cancellationDeltaPercent: number;
}

/** Monthly chart point matching MonthlyAnalyticsDataPoint schema 1:1. */
export interface AnalyticsMonthlyWirePoint {
  readonly month: string;
  readonly mrr: number;
  readonly tenantCount: number;
  readonly cancelledCount: number;
}

/** Optional plan revenue breakdown matching PlanRevenueBreakdown schema 1:1. */
export interface AnalyticsPlanRevenueWirePoint {
  readonly plan: string;
  readonly revenue: number;
  readonly tenantCount: number;
}

/** Full wire payload matching AnalyticsApiDataSchema 1:1. */
export interface AnalyticsApiDataWire {
  readonly metrics: AnalyticsMetricsWire;
  readonly monthly: AnalyticsMonthlyWirePoint[];
  readonly planRevenue: AnalyticsPlanRevenueWirePoint[];
}

/** Resolved UTC half-open window [start, end) with comparison period [prevStart, prevEnd). */
export interface AnalyticsUtcWindow {
  readonly rangeStart: Date;
  readonly rangeEnd: Date;
  readonly prevStart: Date;
  readonly prevEnd: Date;
  readonly seriesStart: Date;
}

/** Raw SQL snapshot row for a single comparison window. */
export interface RawAnalyticsWindowSummary {
  readonly mrr_minor: string;
  readonly active_tenants: number | string;
  readonly cancelled_tenants: number | string;
}

/** Raw SQL row for monthly time series. */
export interface RawAnalyticsMonthlyRow {
  readonly month_label: string;
  readonly mrr_minor: string;
  readonly tenant_count: number | string;
  readonly cancelled_count: number | string;
}

/** Raw SQL row for plan revenue breakdown. */
export interface RawAnalyticsPlanRevenueRow {
  readonly plan_name: string;
  readonly revenue_minor: string;
  readonly tenant_count: number | string;
}
