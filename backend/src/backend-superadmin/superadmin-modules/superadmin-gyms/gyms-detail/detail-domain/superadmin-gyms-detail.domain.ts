// RESPONSIBILITY: Pure domain aggregate, status resolution, health scoring, and usage-meter projection helpers (Rules 71, 89, 113).
// FLOW: ReadRepo -> Mapper -> SuperadminGymDetailDomain -> wire payload.

import { GYM_DETAIL_HEALTH_WEIGHTS } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-constants/superadmin-gyms-detail.constants';

import type {
  RawGymSubscriptionRow,
  RawGymUsageMeterRow,
  SuperadminGymDetailPayload,
  SuperadminGymDetailStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

/** Immutable domain object holding the verified gym detail projection. */
export class SuperadminGymDetailDomain {
  constructor(public readonly overview: SuperadminGymDetailPayload) {}
}

/**
 * Resolves exact status axis from platform_gyms into FE SuperadminGymDetailStatusSchema.
 * @param accessStatus - platform_gyms.access_status.
 * @param subscriptionState - platform_gyms.subscription_state.
 * @returns Normalized status literal.
 */
export function resolveGymDetailStatus(
  accessStatus: string,
  subscriptionState: string,
): SuperadminGymDetailStatus {
  if (accessStatus === 'INACTIVE') return 'SUSPENDED';
  if (subscriptionState === 'ACTIVE') return 'ACTIVE';
  if (subscriptionState === 'TRIAL') return 'TRIAL';
  if (subscriptionState === 'EXPIRED') return 'EXPIRED';
  return 'CANCELLED';
}

/**
 * Computes transparent composite per-gym health score [0..100] from live status, invoices, and open tickets.
 * @param status - Normalized gym status.
 * @param failedPayments - Live OVERDUE/FAILED invoice count.
 * @param openTickets - Live OPEN/IN_PROGRESS/WAITING support ticket count.
 * @returns Clamped integer score in [0, 100].
 */
export function computeGymHealthScore(
  status: SuperadminGymDetailStatus,
  failedPayments: number,
  openTickets: number,
): number {
  const base =
    status === 'ACTIVE'
      ? GYM_DETAIL_HEALTH_WEIGHTS.BASE_ACTIVE
      : status === 'TRIAL'
        ? GYM_DETAIL_HEALTH_WEIGHTS.BASE_TRIAL
        : GYM_DETAIL_HEALTH_WEIGHTS.BASE_OTHER;
  const paymentPts = Math.max(
    0,
    GYM_DETAIL_HEALTH_WEIGHTS.PAYMENT_MAX -
      Math.max(0, failedPayments) * GYM_DETAIL_HEALTH_WEIGHTS.PAYMENT_PENALTY_EACH,
  );
  const ticketPts = Math.max(
    0,
    GYM_DETAIL_HEALTH_WEIGHTS.TICKET_MAX -
      Math.max(0, openTickets) * GYM_DETAIL_HEALTH_WEIGHTS.TICKET_PENALTY_EACH,
  );
  return Math.max(0, Math.min(100, base + paymentPts + ticketPts));
}

const USAGE_LABELS: Readonly<Record<string, string>> = {
  active_members: 'Active Members',
  total_members: 'Total Members',
  staff_count: 'Staff Accounts',
  db_mb: 'Database Storage (MB)',
  media_mb: 'Media Storage (MB)',
};

/**
 * Builds truthful usage bars strictly from real platform_usage_meters rows and plan quotas.
 * @param meters - Latest meter readings keyed by metric_key.
 * @param subscription - Optional active subscription carrying plan quotas.
 * @returns Array of usage bar items (empty when no usage rows exist).
 */
export function buildGymUsageItems(
  meters: readonly RawGymUsageMeterRow[],
  subscription: RawGymSubscriptionRow | null,
): Array<{ label: string; used: number; limit: number; percent: number }> {
  if (meters.length === 0) return [];
  const limitByKey: Record<string, number> = {};
  for (const m of meters) {
    if (m.metric_key.endsWith('_limit')) {
      limitByKey[m.metric_key.replace(/_limit$/, '')] = Math.max(0, Number(m.metric_value));
    }
  }
  if (subscription) {
    limitByKey.active_members ??= Math.max(0, subscription.member_limit);
    limitByKey.total_members ??= Math.max(0, subscription.member_limit);
    limitByKey.staff_count ??= Math.max(0, subscription.max_staff);
    if (subscription.db_limit_gb !== null) {
      limitByKey.db_mb ??= Math.round(Number(subscription.db_limit_gb) * 1024);
    }
    if (subscription.binary_limit_gb !== null) {
      limitByKey.media_mb ??= Math.round(Number(subscription.binary_limit_gb) * 1024);
    }
  }
  const items: Array<{ label: string; used: number; limit: number; percent: number }> = [];
  for (const m of meters) {
    if (m.metric_key.endsWith('_limit')) continue;
    const used = Math.max(0, Number(m.metric_value));
    const limit = Math.max(0, limitByKey[m.metric_key] ?? 0);
    const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
    items.push({ label: USAGE_LABELS[m.metric_key] ?? m.metric_key, used, limit, percent });
  }
  return items;
}
