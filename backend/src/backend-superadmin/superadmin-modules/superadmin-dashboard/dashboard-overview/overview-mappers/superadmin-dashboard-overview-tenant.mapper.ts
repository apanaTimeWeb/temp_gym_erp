// RESPONSIBILITY: Maps raw platform_gyms rows into FE DashboardTenantSchema items (Rules 80, 89).
// FLOW: Series/ReadRepository recent rows -> mapDashboardRecentGymRow() -> DashboardTenantWire.

import { DASHBOARD_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-constants/superadmin-dashboard-overview.constants';
import { resolveDashboardTenantStatus } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-domain/superadmin-dashboard-overview.domain';

import type {
  DashboardTenantWire,
  RawDashboardRecentGymRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview.types';

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/**
 * Converts one raw platform_gyms row into the exact FE DashboardTenantSchema wire item.
 * @param row - Raw database row from platform_gyms.
 * @returns Normalized DashboardTenantWire object.
 */
export function mapDashboardRecentGymRow(row: RawDashboardRecentGymRow): DashboardTenantWire {
  const item: DashboardTenantWire = {
    id: row.id,
    name: row.gym_name,
    ownerName: row.owner_name,
    adminEmail: row.owner_email,
    phone: row.phone,
    status: resolveDashboardTenantStatus(
      row.access_status,
      row.subscription_state,
      row.provisioning_status,
    ),
    plan: row.plan_label,
    createdAt: toIsoString(row.created_at),
    memberCount: Math.max(0, Number(row.member_count)),
    monthlyRevenue: Math.max(0, Number(row.monthly_revenue_minor)),
    currency: row.currency?.trim().toUpperCase() || DASHBOARD_LIMITS.DEFAULT_CURRENCY,
    databaseVersion: row.schema_version,
  };
  if (row.city?.trim()) item.city = row.city.trim();
  if (row.state?.trim()) item.state = row.state.trim();
  if (row.gst_number?.trim()) item.gstin = row.gst_number.trim();
  if (row.trial_ends_at !== null) item.trialEndsAt = toIsoString(row.trial_ends_at);
  return item;
}
