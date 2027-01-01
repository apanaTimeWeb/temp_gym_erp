// RESPONSIBILITY: Maps live MASTER_DB aggregate bundles into strict SuperadminGymDetailPayload (Rules 89, 113, 122).
// FLOW: ReadRepo bundle -> SuperadminGymsDetailMapper.toPayload() -> SuperadminGymDetailDomain.

import { SUPERADMIN_GYM_DETAIL_TABS } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-constants/superadmin-gyms-detail.constants';
import {
  buildGymUsageItems,
  computeGymHealthScore,
  resolveGymDetailStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-domain/superadmin-gyms-detail.domain';
import { SuperadminGymDetailNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-exceptions/superadmin-gyms-detail.exceptions';

import type {
  GymDetailAggregateBundle,
  SuperadminGymDetailPayload,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-types/superadmin-gyms-detail.types';

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Pure mapper projecting live DB rows into FE SuperadminGymDetailDataSchema without fabricating metrics. */
export class SuperadminGymsDetailMapper {
  /** Converts non-null GymDetailAggregateBundle into SuperadminGymDetailPayload. */
  static toPayload(bundle: GymDetailAggregateBundle): SuperadminGymDetailPayload {
    const row = bundle.gym;
    if (!row) {
      throw new SuperadminGymDetailNotFoundException('Cannot map null gym row to SuperadminGymDetailPayload.');
    }
    const status = resolveGymDetailStatus(row.access_status, row.subscription_state);
    const createdIso = toIso(row.created_at);
    const sub = bundle.subscription;
    const monthlyIncome = sub
      ? Math.max(0, Number(sub.monthly_amount_minor))
      : Math.max(0, Number(row.monthly_revenue_minor));
    const currency = (sub?.currency ?? row.currency).trim().toUpperCase();
    const failedPayments = Math.max(0, Number(bundle.billing.failed_payments));
    const openTickets = Math.max(0, Number(bundle.support.open_tickets));
    const avgResponseHours = Math.max(0, Number(bundle.support.avg_response_hours));
    const renewalIso = sub
      ? toIso(sub.expires_at)
      : row.trial_ends_at
        ? toIso(row.trial_ends_at)
        : createdIso;
    const nextPaymentIso = bundle.billing.next_due_at
      ? toIso(bundle.billing.next_due_at)
      : renewalIso;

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
      ...(row.trial_ends_at ? { trialEndsAt: toIso(row.trial_ends_at) } : {}),
      memberCount: Math.max(0, Number(row.member_count)),
      monthlyRevenue: monthlyIncome,
      currency,
      plan: sub?.plan_name ?? row.plan_label,
      databaseVersion: row.schema_version,
      tabs: [...SUPERADMIN_GYM_DETAIL_TABS],
      health: {
        score: computeGymHealthScore(status, failedPayments, openTickets),
        loginTrend: 0,
        memberTrend: 0,
        paymentFailures: failedPayments,
        openTickets,
      },
      usage: buildGymUsageItems(bundle.usageMeters, sub),
      billing: {
        monthlyIncome,
        nextPayment: nextPaymentIso,
        failedPayments,
        discount: bundle.billing.has_discount ? 'APPLIED' : 'NONE',
        currency,
      },
      support: {
        openTickets,
        averageResponseHours: avgResponseHours,
        satisfaction: 0,
      },
      activity: bundle.activities.map((evt) => ({
        date: toIso(evt.created_at),
        event: `${evt.event_type}: ${evt.to_value}`,
      })),
      subscription: {
        plan: sub?.plan_name ?? row.plan_label,
        started: sub ? toIso(sub.starts_at) : createdIso,
        renewal: renewalIso,
        monthlyIncome,
        currency,
      },
    };
  }
}
