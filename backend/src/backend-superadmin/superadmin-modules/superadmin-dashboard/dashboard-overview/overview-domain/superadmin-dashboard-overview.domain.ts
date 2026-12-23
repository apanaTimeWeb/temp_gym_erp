// RESPONSIBILITY: Pure framework-free domain model, status normalization, health scoring, and percentage delta helpers (Rules 71, 89).
// FLOW: Mappers & Services -> pure side-effect-free domain helpers (zero ORM/Express imports).

import { DASHBOARD_HEALTH_WEIGHTS } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-constants/superadmin-dashboard-overview.constants';

import type {
  DashboardTenantStatus,
  DashboardTenantWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview.types';

/** Pure domain model separating SQL aggregates from wire serialization (Rule 89). */
export interface DashboardOverviewDomainModel {
  readonly currency: string;
  readonly totalGyms: number;
  readonly activeGyms: number;
  readonly suspendedGyms: number;
  readonly trialGyms: number;
  readonly totalEndUsers: number;
  readonly monthlyRecurringRevenue: number;
  readonly mrrDeltaPercent: number;
  readonly arrDeltaPercent: number;
  readonly arpu: number;
  readonly overdueInvoicesCount: number;
  readonly pendingRevenue: number;
  readonly trialsExpiringIn7Days: number;
  readonly platformHealthScore: number | undefined;
  readonly revenueByTier: ReadonlyArray<{
    plan: string;
    amount: number;
    currency: string;
    tenantCount: number;
  }>;
  readonly revenueByGeography: ReadonlyArray<{
    region: string;
    revenue: number;
    currency: string;
  }>;
  readonly recentOnboards: readonly DashboardTenantWire[];
  readonly revenue: ReadonlyArray<{ month: string; mrr: number; currency: string }>;
  readonly growth: ReadonlyArray<{ month: string; gyms: number }>;
}

/**
 * Maps MASTER_DB gym status axes to the single FE DashboardTenantSchema status enum.
 * @param accessStatus - platform_gyms.access_status value.
 * @param subscriptionState - platform_gyms.subscription_state value.
 * @param provisioningStatus - platform_gyms.provisioning_status value.
 * @returns Normalized DashboardTenantStatus literal.
 */
export function resolveDashboardTenantStatus(
  accessStatus: string,
  subscriptionState: string,
  provisioningStatus: string,
): DashboardTenantStatus {
  if (accessStatus === 'INACTIVE' || provisioningStatus === 'SUSPENDED') return 'SUSPENDED';
  if (subscriptionState === 'ACTIVE') return 'ACTIVE';
  if (subscriptionState === 'TRIAL') return 'TRIAL';
  return 'CANCELLED';
}

/**
 * Computes percentage delta rounded to 1 decimal place (0 when both periods are zero).
 * @param current - Current window integer value.
 * @param previous - Equal-length previous window integer value.
 * @returns Percentage change rounded to 0.1.
 */
export function calcPercentDelta(current: number, previous: number): number {
  if (previous > 0) return Math.round(((current - previous) / previous) * 1000) / 10;
  return current > 0 ? 100 : 0;
}

/**
 * Computes transparent composite health score [0..100]; returns undefined when totalGyms === 0 (never fakes score).
 * @param input - Real platform gym and overdue invoice counts.
 * @returns Integer score in [0, 100] or undefined on empty platform.
 */
export function computePlatformHealthScore(input: {
  totalGyms: number;
  activeGyms: number;
  suspendedGyms: number;
  cancelledGyms: number;
  overdueInvoicesCount: number;
}): number | undefined {
  if (input.totalGyms <= 0) return undefined;
  const activePts = Math.round(
    (input.activeGyms / input.totalGyms) * DASHBOARD_HEALTH_WEIGHTS.ACTIVE_RATIO_MAX,
  );
  const nonSuspendedPts = Math.round(
    (Math.max(0, input.totalGyms - input.suspendedGyms) / input.totalGyms) *
      DASHBOARD_HEALTH_WEIGHTS.NON_SUSPENDED_MAX,
  );
  const invoicePenalty =
    (Math.min(input.overdueInvoicesCount, input.totalGyms) / input.totalGyms) *
    DASHBOARD_HEALTH_WEIGHTS.INVOICE_STANDING_MAX;
  const invoicePts = Math.max(
    0,
    Math.round(DASHBOARD_HEALTH_WEIGHTS.INVOICE_STANDING_MAX - invoicePenalty),
  );
  const nonCancelledPts = Math.round(
    (Math.max(0, input.totalGyms - input.cancelledGyms) / input.totalGyms) *
      DASHBOARD_HEALTH_WEIGHTS.NON_CANCELLED_MAX,
  );
  return Math.max(0, Math.min(100, activePts + nonSuspendedPts + invoicePts + nonCancelledPts));
}
