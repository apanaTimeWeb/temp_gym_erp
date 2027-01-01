// RESPONSIBILITY: Pure mapper computing honest SaaS KPIs (MRR, ARR, ARPU, churn, LTV, CAC=0) from SQL rows (Rules 89, 122).
// FLOW: QueryService -> SuperadminAnalyticsDashboardMapper -> AnalyticsApiDataWire (zero fabricated metrics).

import type { AnalyticsDashboardDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-domain/superadmin-analytics-dashboard.domain';
import type {
  AnalyticsApiDataWire,
  RawAnalyticsMonthlyRow,
  RawAnalyticsPlanRevenueRow,
  RawAnalyticsWindowSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-types/superadmin-analytics-dashboard.types';

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function calcChurnRate(active: number, cancelled: number): number {
  const denom = active + cancelled;
  return denom > 0 ? round1((cancelled / denom) * 100) : 0;
}

function calcDeltaPercent(current: number, previous: number): number {
  if (previous > 0) return round1(((current - previous) / previous) * 100);
  return current > 0 ? 100 : 0;
}

/** Pure mapper converting real PostgreSQL SaaS subscription aggregates into FE AnalyticsApiDataSchema shape. */
export class SuperadminAnalyticsDashboardMapper {
  /** Builds framework-free domain snapshot from current/previous window aggregates and series rows. */
  static toDomain(input: {
    currency: string;
    current: RawAnalyticsWindowSummary;
    previous: RawAnalyticsWindowSummary;
    monthlyRows: readonly RawAnalyticsMonthlyRow[];
    planRows: readonly RawAnalyticsPlanRevenueRow[];
  }): AnalyticsDashboardDomainModel {
    const mrrMinor = Math.max(0, Number(input.current.mrr_minor));
    const prevMrrMinor = Math.max(0, Number(input.previous.mrr_minor));
    const activeTenants = Math.max(0, Number(input.current.active_tenants));
    const prevActiveTenants = Math.max(0, Number(input.previous.active_tenants));
    const cancelled = Math.max(0, Number(input.current.cancelled_tenants));
    const prevCancelled = Math.max(0, Number(input.previous.cancelled_tenants));

    const arrMinor = mrrMinor * 12;
    const arpuMinor = activeTenants > 0 ? Math.round(mrrMinor / activeTenants) : 0;
    const cancellationRate = calcChurnRate(activeTenants, cancelled);
    const prevCancelRate = calcChurnRate(prevActiveTenants, prevCancelled);
    const ltvMinor = cancellationRate > 0 ? Math.round(arpuMinor / (cancellationRate / 100)) : 0;
    // CAC remains 0 honestly until a platform marketing-spend table is introduced (never fabricate).
    const cacMinor = 0;
    const mrrDeltaPercent = calcDeltaPercent(mrrMinor, prevMrrMinor);

    return {
      currency: input.currency,
      mrrMinor,
      arrMinor,
      arpuMinor,
      ltvMinor,
      cacMinor,
      activeTenants,
      cancellationRate,
      mrrDeltaPercent,
      arrDeltaPercent: mrrDeltaPercent,
      cancellationDeltaPercent: round1(cancellationRate - prevCancelRate),
      monthly: input.monthlyRows.map((row) => ({
        month: row.month_label,
        mrr: Math.max(0, Number(row.mrr_minor)),
        tenantCount: Math.max(0, Number(row.tenant_count)),
        cancelledCount: Math.max(0, Number(row.cancelled_count)),
      })),
      planRevenue: input.planRows.map((row) => ({
        plan: row.plan_name,
        revenue: Math.max(0, Number(row.revenue_minor)),
        tenantCount: Math.max(0, Number(row.tenant_count)),
      })),
    };
  }

  /** Serializes domain snapshot to exact AnalyticsApiDataSchema wire payload. */
  static toWire(model: AnalyticsDashboardDomainModel): AnalyticsApiDataWire {
    return {
      metrics: {
        mrr: model.mrrMinor,
        arr: model.arrMinor,
        cancellationRate: model.cancellationRate,
        ltv: model.ltvMinor,
        cac: model.cacMinor,
        currency: model.currency,
        activeTenants: model.activeTenants,
        arpu: model.arpuMinor,
        mrrDeltaPercent: model.mrrDeltaPercent,
        arrDeltaPercent: model.arrDeltaPercent,
        cancellationDeltaPercent: model.cancellationDeltaPercent,
      },
      monthly: [...model.monthly],
      planRevenue: [...model.planRevenue],
    };
  }
}
