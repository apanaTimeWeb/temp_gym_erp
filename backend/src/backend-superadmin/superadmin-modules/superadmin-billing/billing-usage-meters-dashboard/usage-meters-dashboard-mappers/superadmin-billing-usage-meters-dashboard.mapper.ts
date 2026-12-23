// RESPONSIBILITY: Maps aggregated MASTER_DB usage meter rows into FE UsageMeterSchema 1:1 (Rules 70, 71).
// FLOW: QueryService -> mapUsageMeterRowToWire -> GET /superadmin/usage-meters response.

import {
  megabytesToGb,
  toNonNegativeSafeInt,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-domain/superadmin-billing-usage-meters-dashboard.domain';

import type {
  RawUsageMeterAggregateRow,
  UsageMeterWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-types/superadmin-billing-usage-meters-dashboard.types';

function formatCycleDate(value: string | Date): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value.slice(0, 10);
}

/** Projects one gym's aggregated usage/quota row into UsageMeterSchema (omits null apiCallsLimit). */
export function mapUsageMeterRowToWire(row: RawUsageMeterAggregateRow): UsageMeterWireItem {
  const activeMembersRaw = row.active_members !== null ? row.active_members : row.gym_member_count;
  const activeMembers = toNonNegativeSafeInt(activeMembersRaw, 'usage.active_members');
  const totalMembers = Math.max(
    activeMembers,
    toNonNegativeSafeInt(row.total_members ?? activeMembersRaw, 'usage.total_members'),
  );
  const storageLimitNum = Number(row.storage_limit_gb);
  const storageLimitGb =
    Number.isFinite(storageLimitNum) && storageLimitNum >= 0
      ? Math.round(storageLimitNum * 100) / 100
      : 0;

  const item: UsageMeterWireItem = {
    id: row.gym_id,
    tenantId: row.gym_id,
    tenantName: row.gym_name.trim(),
    smsSent: toNonNegativeSafeInt(row.sms_sent, 'usage.sms_sent'),
    smsLimit: toNonNegativeSafeInt(row.sms_limit, 'usage.sms_limit'),
    whatsappMessagesSent: toNonNegativeSafeInt(row.whatsapp_sent, 'usage.whatsapp_sent'),
    whatsappLimit: toNonNegativeSafeInt(row.whatsapp_limit, 'usage.whatsapp_limit'),
    emailsSent: toNonNegativeSafeInt(row.emails_sent, 'usage.emails_sent'),
    emailLimit: toNonNegativeSafeInt(row.email_limit, 'usage.email_limit'),
    apiCallsCount: toNonNegativeSafeInt(row.api_calls, 'usage.api_calls'),
    databaseGb: megabytesToGb(row.db_mb),
    mediaGb: megabytesToGb(row.media_mb),
    storageLimitGb,
    activeMembers,
    totalMembers,
    memberLimit: toNonNegativeSafeInt(row.member_limit, 'usage.member_limit'),
    staffCount: toNonNegativeSafeInt(row.staff_count, 'usage.staff_count'),
    staffLimit: toNonNegativeSafeInt(row.staff_limit, 'usage.staff_limit'),
    billingCycleEnd: formatCycleDate(row.billing_cycle_end),
  };

  if (row.api_calls_limit !== null) {
    item.apiCallsLimit = toNonNegativeSafeInt(row.api_calls_limit, 'usage.api_calls_limit');
  }
  return item;
}
