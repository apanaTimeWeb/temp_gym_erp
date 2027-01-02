// RESPONSIBILITY: Pure mapper transforming TENANT_DB rows into typed Member Portal wire payloads (Rule 0A.2 & 34).
// FLOW: QueryService / CommandService -> MemberAccountOverviewMapper -> Controller -> ApiSuccess<T>.

import type {
  MemberAttendanceItemPayload,
  MemberBookingsPayload,
  MemberIdentityRow,
  MemberPaymentItemPayload,
  MemberProfilePayload,
  MemberSubscriptionPayload,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-types/member-account-overview.types';

/** Pure mapper normalizing numeric minor units and preserving verified FE wire keys. */
export class MemberAccountOverviewMapper {
  static toSubscription(
    row: Record<string, unknown>,
    fallbackCurrency: string,
    includeFreeze = false,
  ): MemberSubscriptionPayload {
    const base: MemberSubscriptionPayload = {
      id: String(row.id),
      planName: String(row.plan_name ?? 'Membership Plan'),
      startDate: String(row.start_date),
      endDate: String(row.end_date),
      status: String(row.status),
      totalMinor: Number(row.total_minor ?? 0),
      paidMinor: Number(row.paid_minor ?? 0),
      dueMinor: Number(row.due_minor ?? 0),
      currency: String(row.currency ?? fallbackCurrency),
    };
    return includeFreeze
      ? {
          ...base,
          freezeFrom: (row.freeze_from as string | null) ?? null,
          freezeUntil: (row.freeze_until as string | null) ?? null,
        }
      : base;
  }

  static toAttendanceItem(row: Record<string, unknown>): MemberAttendanceItemPayload {
    return {
      id: String(row.id),
      date: String(row.attendance_date),
      status: String(row.status),
      checkInAt: (row.check_in_at as Date | string | null) ?? null,
      checkOutAt: (row.check_out_at as Date | string | null) ?? null,
      method: String(row.check_in_method ?? 'MANUAL'),
      sessionType: String(row.session_type ?? 'GENERAL'),
    };
  }

  static toBookings(input: {
    sessions: Array<Record<string, unknown>>;
    ptAssignments: Array<Record<string, unknown>>;
    dietPlans: Array<Record<string, unknown>>;
    workoutPlans: Array<Record<string, unknown>>;
  }): MemberBookingsPayload {
    return {
      sessions: input.sessions.map((s) => ({
        id: String(s.id),
        scheduledAt: s.scheduled_at as Date | string,
        durationMinutes: Number(s.duration_minutes ?? 60),
        status: String(s.status),
        trainerName: String(s.trainer_name ?? 'Trainer'),
        notes: (s.notes as string | null) ?? null,
      })),
      ptAssignments: input.ptAssignments.map((p) => ({
        id: String(p.id),
        trainerName: String(p.trainer_name ?? 'Trainer'),
        status: String(p.status),
        totalSessions: Number(p.total_sessions ?? 0),
        completedSessions: Number(p.completed_sessions ?? 0),
        remainingSessions: Number(p.remaining_sessions ?? 0),
        startDate: (p.start_date as string | null) ?? null,
        endDate: (p.end_date as string | null) ?? null,
      })),
      // Preserves exact snake_case wire keys currently consumed by frontend_member/member_bookings.
      dietPlans: input.dietPlans.map((d) => ({
        id: String(d.id), title: String(d.title), goal: (d.goal as string | null) ?? null,
        calories_target: d.calories_target != null ? Number(d.calories_target) : null,
        start_date: String(d.start_date), end_date: (d.end_date as string | null) ?? null,
      })),
      workoutPlans: input.workoutPlans.map((w) => ({
        id: String(w.id), title: String(w.title), goal: (w.goal as string | null) ?? null,
        level: (w.level as string | null) ?? null,
        start_date: String(w.start_date), end_date: (w.end_date as string | null) ?? null,
      })),
    };
  }

  static toPaymentItem(row: Record<string, unknown>, fallbackCurrency: string): MemberPaymentItemPayload {
    return {
      id: String(row.id), amountMinor: Number(row.amount_minor ?? 0),
      gstMinor: Number(row.gst_amount_minor ?? 0), discountMinor: Number(row.discount_minor ?? 0),
      currency: String(row.currency ?? fallbackCurrency), method: String(row.method),
      status: String(row.status), invoiceNumber: (row.invoice_number as string | null) ?? null,
      receiptNumber: (row.receipt_number as string | null) ?? null,
      paidAt: (row.paid_at ?? row.created_at) as Date | string, notes: (row.notes as string | null) ?? null,
    };
  }

  static toProfile(member: MemberIdentityRow): MemberProfilePayload {
    return {
      id: member.id, memberCode: member.member_code, fullName: member.full_name,
      email: member.email, phone: member.phone, status: member.status, joinedDate: member.joined_date,
      branchName: member.branch_name, address: member.address, bloodGroup: member.blood_group,
      emergencyContactName: member.emergency_contact_name, emergencyContactPhone: member.emergency_contact_phone,
      photoUrl: member.photo_url,
    };
  }
}
