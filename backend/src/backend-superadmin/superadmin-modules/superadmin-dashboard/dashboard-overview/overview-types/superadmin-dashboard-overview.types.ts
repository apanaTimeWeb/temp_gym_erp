// RESPONSIBILITY: Declares raw SQL rows, pure domain model, and frozen FE wire types for dashboard-overview (Rule 89).
// FLOW: ReadRepository raw rows -> DashboardOverviewDomainModel -> SuperadminDashboardApiDataWire.

/** Wire tenant status union matching FE DashboardTenantSchema 1:1. */
export type DashboardTenantStatus = 'ACTIVE' | 'SUSPENDED' | 'TRIAL' | 'CANCELLED';

/** Raw aggregate row for platform gym counts and invoice receivables. */
export interface RawDashboardCountsRow {
  currency: string | null;
  earliest_start: Date | string | null;
  total_gyms: number;
  active_gyms: number;
  suspended_gyms: number;
  trial_gyms: number;
  cancelled_gyms: number;
  total_end_users: string;
  trials_expiring_7d: number;
  overdue_invoices_count: number;
  pending_revenue_minor: string;
}

/** Raw normalized subscription summary for one UTC window. */
export interface RawDashboardWindowRevenueRow {
  mrr_minor: string;
  active_paying_tenants: number;
}

/** Raw monthly revenue point from LATERAL generate_series query. */
export interface RawDashboardRevenueSeriesRow {
  month_label: string;
  mrr_minor: string;
}

/** Raw monthly new-gym signup point from LATERAL generate_series query. */
export interface RawDashboardGrowthSeriesRow {
  month_label: string;
  gyms: number;
}

/** Raw revenue grouped by SaaS plan tier. */
export interface RawDashboardTierRevenueRow {
  plan_name: string;
  amount_minor: string;
  tenant_count: number;
}

/** Raw revenue grouped by tenant geography (state/city/Unspecified). */
export interface RawDashboardGeoRevenueRow {
  region: string;
  revenue_minor: string;
}

/** Raw recent tenant onboarding row from platform_gyms. */
export interface RawDashboardRecentGymRow {
  id: string;
  gym_name: string;
  owner_name: string;
  owner_email: string;
  phone: string;
  access_status: string;
  subscription_state: string;
  provisioning_status: string;
  plan_label: string;
  created_at: Date | string;
  member_count: number;
  monthly_revenue_minor: string;
  currency: string;
  schema_version: string;
  city: string | null;
  state: string | null;
  gst_number: string | null;
  trial_ends_at: Date | string | null;
}

/** Resolved half-open UTC comparison windows [start, end). */
export interface DashboardUtcWindow {
  readonly rangeStart: Date;
  readonly rangeEnd: Date;
  readonly prevStart: Date;
  readonly prevEnd: Date;
  readonly seriesStart: Date;
}

/** Wire tenant item matching FE DashboardTenantSchema 1:1. */
export interface DashboardTenantWire {
  id: string;
  name: string;
  ownerName: string;
  adminEmail: string;
  phone: string;
  status: DashboardTenantStatus;
  plan: string;
  createdAt: string;
  memberCount: number;
  monthlyRevenue: number;
  currency: string;
  databaseVersion: string;
  city?: string;
  state?: string;
  gstin?: string;
  trialEndsAt?: string;
}

/** Wire metrics block matching FE SaaSDashboardMetricsSchema 1:1 (all money in integer minor units). */
export interface DashboardMetricsWire {
  currency: string;
  totalGyms: number;
  activeGyms: number;
  suspendedGyms: number;
  trialGyms: number;
  totalEndUsers: number;
  monthlyRecurringRevenue: number;
  mrrDeltaPercent?: number;
  arrDeltaPercent?: number;
  arpu?: number;
  revenueByTier?: Array<{ plan: string; amount: number; currency: string; tenantCount?: number }>;
  revenueByGeography?: Array<{ region: string; revenue: number; currency: string }>;
  overdueInvoicesCount: number;
  pendingRevenue: number;
  recentOnboards: DashboardTenantWire[];
  platformHealthScore?: number;
  trialsExpiringIn7Days?: number;
}

/** Frozen API payload matching FE SuperadminDashboardApiDataSchema 1:1. */
export interface SuperadminDashboardApiDataWire {
  metrics: DashboardMetricsWire;
  revenue: Array<{ month: string; mrr: number; currency: string }>;
  growth: Array<{ month: string; gyms: number }>;
}
