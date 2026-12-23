// RESPONSIBILITY: Declares strict TypeScript wire contracts and raw SQL row shapes for billing-usage-meters-dashboard (Rule 70).
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController -> FE UsageMeterSchema 1:1.

import type { USAGE_METER_DATE_RANGES } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-constants/superadmin-billing-usage-meters-dashboard.constants';

export type UsageMeterDateRange = (typeof USAGE_METER_DATE_RANGES)[number];

/** Wire contract matching FE UsageMeterSchema 1:1 (apiCallsLimit omitted when absent). */
export interface UsageMeterWireItem {
  id: string;
  tenantId: string;
  tenantName: string;
  smsSent: number;
  smsLimit: number;
  whatsappMessagesSent: number;
  whatsappLimit: number;
  emailsSent: number;
  emailLimit: number;
  apiCallsCount: number;
  apiCallsLimit?: number;
  databaseGb: number;
  mediaGb: number;
  storageLimitGb: number;
  activeMembers: number;
  totalMembers: number;
  memberLimit: number;
  staffCount: number;
  staffLimit: number;
  billingCycleEnd: string;
}

/** Aggregated raw SQL row joining platform_usage_meters, platform_gyms, active subscription, and plan. */
export interface RawUsageMeterAggregateRow {
  gym_id: string;
  gym_name: string;
  gym_member_count: string | number;
  sms_sent: string | number;
  sms_limit: string | number;
  whatsapp_sent: string | number;
  whatsapp_limit: string | number;
  emails_sent: string | number;
  email_limit: string | number;
  api_calls: string | number;
  api_calls_limit: string | number | null;
  db_mb: string | number;
  media_mb: string | number;
  active_members: string | number | null;
  total_members: string | number | null;
  staff_count: string | number;
  member_limit: string | number;
  staff_limit: string | number;
  storage_limit_gb: string | number;
  billing_cycle_end: string | Date;
}

/** Normalized inclusive calendar bounds passed to SQL queries. */
export interface NormalizedUsageDateBounds {
  fromDate: string;
  toDate: string;
}
