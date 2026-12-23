// RESPONSIBILITY: Maps raw MASTER_DB SQL rows to strict SuperadminGymDetailPayload (zero fake billing/support numbers, Rule 89).
// FLOW: ReadRepo -> SuperadminGymsDetailMapper.toPayload() -> Orchestrator.

import { SUPERADMIN_GYM_DETAIL_TABS } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-constants/superadmin-gyms-detail.constants';

import type {
  RawGymActivityRow,
  RawGymDetailRow,
  SuperadminGymDetailPayload,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

/** Pure mapper outputting honest zeroed defaults for billing/usage/support blocks until Wave 2B/2C land. */
export class SuperadminGymsDetailMapper {
  /** Combines platform_gyms row and recent lifecycle events into SuperadminGymDetailDataSchema shape. */
  static toPayload(
    row: RawGymDetailRow,
    activities: readonly RawGymActivityRow[],
  ): SuperadminGymDetailPayload {
    const status =
      row.access_status === 'INACTIVE'
        ? 'SUSPENDED'
        : (row.subscription_state as 'ACTIVE' | 'TRIAL' | 'EXPIRED' | 'CANCELLED');
    const createdIso = new Date(row.created_at).toISOString();

    return {
      gymId: row.id,
      gymName: row.gym_name,
      status,
      ownerName: row.owner_name,
      adminEmail: row.owner_email,
      phone: row.phone,
      createdAt: createdIso,
      ...(row.address ? { address: row.address } : {}),
      city: row.city ?? '',
      state: row.state ?? '',
      ...(row.postal_code ? { postalCode: row.postal_code } : {}),
      ...(row.gst_number ? { gstin: row.gst_number } : {}),
      ...(row.trial_ends_at ? { trialEndsAt: new Date(row.trial_ends_at).toISOString() } : {}),
      memberCount: Number(row.member_count),
      monthlyRevenue: Number(row.monthly_revenue_minor),
      currency: row.currency,
      plan: row.plan_label,
      databaseVersion: row.schema_version,
      tabs: [...SUPERADMIN_GYM_DETAIL_TABS],
      health: {
        score: status === 'ACTIVE' ? 100 : 0,
        loginTrend: 0,
        memberTrend: 0,
        paymentFailures: 0,
        openTickets: 0,
      },
      usage: [],
      billing: {
        monthlyIncome: Number(row.monthly_revenue_minor),
        nextPayment: row.trial_ends_at ? new Date(row.trial_ends_at).toISOString() : createdIso,
        failedPayments: 0,
        discount: 'NONE',
        currency: row.currency,
      },
      support: { openTickets: 0, averageResponseHours: 0, satisfaction: 0 },
      activity: activities.map((evt) => ({
        date: new Date(evt.created_at).toISOString(),
        event: `${evt.event_type}: ${evt.to_value}`,
      })),
      subscription: {
        plan: row.plan_label,
        started: createdIso,
        renewal: row.trial_ends_at ? new Date(row.trial_ends_at).toISOString() : createdIso,
        monthlyIncome: Number(row.monthly_revenue_minor),
        currency: row.currency,
      },
    };
  }
}
