// RESPONSIBILITY: Maps raw SQL aggregates through DashboardOverviewDomainModel to FE wire payload (Rules 80, 89, 122).
// FLOW: Raw SQL rows -> toDashboardDomainModel() -> mapDashboardDomainToWire().

import { DASHBOARD_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-constants/superadmin-dashboard-overview.constants';
import {
  calcPercentDelta,
  computePlatformHealthScore,
  type DashboardOverviewDomainModel,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-domain/superadmin-dashboard-overview.domain';
import { mapDashboardRecentGymRow } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview-tenant.mapper';

import type {
  RawDashboardCountsRow,
  RawDashboardGeoRevenueRow,
  RawDashboardGrowthSeriesRow,
  RawDashboardRecentGymRow,
  RawDashboardRevenueSeriesRow,
  RawDashboardTierRevenueRow,
  RawDashboardWindowRevenueRow,
  SuperadminDashboardApiDataWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview.types';

/** Converts live PostgreSQL aggregates into a framework-free DashboardOverviewDomainModel (Rule 89). */
export function toDashboardDomainModel(input: {
  counts: RawDashboardCountsRow;
  currentRev: RawDashboardWindowRevenueRow;
  previousRev: RawDashboardWindowRevenueRow;
  revenueRows: readonly RawDashboardRevenueSeriesRow[];
  growthRows: readonly RawDashboardGrowthSeriesRow[];
  tierRows: readonly RawDashboardTierRevenueRow[];
  geoRows: readonly RawDashboardGeoRevenueRow[];
  recentRows: readonly RawDashboardRecentGymRow[];
}): DashboardOverviewDomainModel {
  const currency = input.counts.currency?.trim().toUpperCase() || DASHBOARD_LIMITS.DEFAULT_CURRENCY;
  const totalGyms = Math.max(0, Number(input.counts.total_gyms));
  const activeGyms = Math.max(0, Number(input.counts.active_gyms));
  const suspendedGyms = Math.max(0, Number(input.counts.suspended_gyms));
  const cancelledGyms = Math.max(0, Number(input.counts.cancelled_gyms));
  const overdueInvoicesCount = Math.max(0, Number(input.counts.overdue_invoices_count));
  const mrrMinor = Math.max(0, Number(input.currentRev.mrr_minor));
  const prevMrrMinor = Math.max(0, Number(input.previousRev.mrr_minor));
  const activePaying = Math.max(0, Number(input.currentRev.active_paying_tenants));
  const mrrDeltaPercent = calcPercentDelta(mrrMinor, prevMrrMinor);

  return {
    currency,
    totalGyms,
    activeGyms,
    suspendedGyms,
    trialGyms: Math.max(0, Number(input.counts.trial_gyms)),
    totalEndUsers: Math.max(0, Number(input.counts.total_end_users)),
    monthlyRecurringRevenue: mrrMinor,
    mrrDeltaPercent,
    arrDeltaPercent: mrrDeltaPercent,
    arpu: activePaying > 0 ? Math.round(mrrMinor / activePaying) : 0,
    overdueInvoicesCount,
    pendingRevenue: Math.max(0, Number(input.counts.pending_revenue_minor)),
    trialsExpiringIn7Days: Math.max(0, Number(input.counts.trials_expiring_7d)),
    platformHealthScore: computePlatformHealthScore({
      totalGyms,
      activeGyms,
      suspendedGyms,
      cancelledGyms,
      overdueInvoicesCount,
    }),
    revenueByTier: input.tierRows.map((r) => ({
      plan: r.plan_name,
      amount: Math.max(0, Number(r.amount_minor)),
      currency,
      tenantCount: Math.max(0, Number(r.tenant_count)),
    })),
    revenueByGeography: input.geoRows.map((r) => ({
      region: r.region,
      revenue: Math.max(0, Number(r.revenue_minor)),
      currency,
    })),
    recentOnboards: input.recentRows.map(mapDashboardRecentGymRow),
    revenue: input.revenueRows.map((r) => ({
      month: r.month_label,
      mrr: Math.max(0, Number(r.mrr_minor)),
      currency,
    })),
    growth: input.growthRows.map((r) => ({
      month: r.month_label,
      gyms: Math.max(0, Number(r.gyms)),
    })),
  };
}

/** Projects DashboardOverviewDomainModel to exact FE SuperadminDashboardApiDataSchema shape. */
export function mapDashboardDomainToWire(
  model: DashboardOverviewDomainModel,
): SuperadminDashboardApiDataWire {
  return {
    metrics: {
      currency: model.currency,
      totalGyms: model.totalGyms,
      activeGyms: model.activeGyms,
      suspendedGyms: model.suspendedGyms,
      trialGyms: model.trialGyms,
      totalEndUsers: model.totalEndUsers,
      monthlyRecurringRevenue: model.monthlyRecurringRevenue,
      mrrDeltaPercent: model.mrrDeltaPercent,
      arrDeltaPercent: model.arrDeltaPercent,
      arpu: model.arpu,
      revenueByTier: [...model.revenueByTier],
      revenueByGeography: [...model.revenueByGeography],
      overdueInvoicesCount: model.overdueInvoicesCount,
      pendingRevenue: model.pendingRevenue,
      recentOnboards: [...model.recentOnboards],
      ...(model.platformHealthScore !== undefined
        ? { platformHealthScore: model.platformHealthScore }
        : {}),
      trialsExpiringIn7Days: model.trialsExpiringIn7Days,
    },
    revenue: [...model.revenue],
    growth: [...model.growth],
  };
}
