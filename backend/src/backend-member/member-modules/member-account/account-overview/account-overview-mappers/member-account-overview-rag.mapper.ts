// RESPONSIBILITY: Local RAG markdown serializer for all Member Portal GET endpoints with PII masking (Rule 117).
// FLOW: @RagResponse(mapperFn) -> ResponseInterceptor detects ?format=rag -> text/markdown; charset=utf-8.

import {
  maskEmail,
  maskPhone,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-domain/member-account-overview.domain';

import type {
  MemberAttendanceItemPayload,
  MemberBookingsPayload,
  MemberDashboardPayload,
  MemberPaymentItemPayload,
  MemberProfilePayload,
  MemberSubscriptionPayload,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-types/member-account-overview.types';

/** Pure module-local RAG mappers masking email, phone, and emergency contact PII. */
export function mapMemberDashboardToRag(data: MemberDashboardPayload): string {
  const plan = data.activeSubscription ? `${data.activeSubscription.planName} (${data.activeSubscription.status})` : 'None';
  return [
    `# Member Dashboard — ${data.member.memberCode}`,
    `- Status: ${data.member.status}`,
    `- Branch: ${data.member.branchName ?? '—'}`,
    `- Active Plan: ${plan}`,
    `- Visits This Month: ${data.visitsThisMonth}`,
    `- Unread Notifications: ${data.unreadNotifications}`,
    `- Total Paid (minor ${data.member.currency}): ${data.totalPaidMinor}`,
    `- Total Due (minor ${data.member.currency}): ${data.totalDueMinor}`,
  ].join('\n');
}

export function mapMemberMembershipsToRag(data: ReadonlyArray<MemberSubscriptionPayload>): string {
  if (data.length === 0) return '# Memberships\nNo subscriptions found.';
  return [
    '# Memberships',
    ...data.map((s) => `- ${s.planName} | ${s.status} | ${s.startDate} to ${s.endDate} | dueMinor=${s.dueMinor} ${s.currency}`),
  ].join('\n');
}

export function mapMemberAttendanceToRag(data: ReadonlyArray<MemberAttendanceItemPayload>): string {
  if (data.length === 0) return '# Attendance\nNo attendance records found.';
  return [
    '# Attendance',
    ...data.map((a) => `- ${a.date} | ${a.status} | ${a.method} | ${a.sessionType}`),
  ].join('\n');
}

export function mapMemberBookingsToRag(data: MemberBookingsPayload): string {
  return [
    '# Bookings & Plans',
    `- Sessions: ${data.sessions.length}`,
    `- PT Assignments: ${data.ptAssignments.length}`,
    `- Diet Plans: ${data.dietPlans.length}`,
    `- Workout Plans: ${data.workoutPlans.length}`,
  ].join('\n');
}

export function mapMemberPaymentsToRag(data: ReadonlyArray<MemberPaymentItemPayload>): string {
  if (data.length === 0) return '# Payments\nNo payment records found.';
  return [
    '# Payments',
    ...data.map((p) => `- ${p.invoiceNumber ?? p.id} | ${p.status} | ${p.method} | amountMinor=${p.amountMinor} ${p.currency}`),
  ].join('\n');
}

export function mapMemberProfileToRag(data: MemberProfilePayload): string {
  return [
    `# Member Profile — ${data.memberCode}`,
    `- Name: ${data.fullName}`,
    `- Email: ${maskEmail(data.email)}`,
    `- Phone: ${maskPhone(data.phone)}`,
    `- Status: ${data.status}`,
    `- Branch: ${data.branchName ?? '—'}`,
  ].join('\n');
}
