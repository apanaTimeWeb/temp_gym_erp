// RESPONSIBILITY: Local Markdown mappers powering ?format=rag on coaching sessions GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local mapper -> text/markdown; charset=utf-8 (masks phone & omits internal IDs).

import { maskPhone } from '@/core/utils/sanitization.utils';

import type {
  TrainerBookingRequestWireData,
  TrainerSessionMemberWireData,
  TrainerSessionWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';

/** Renders sessions list as concise Markdown without phone/internal IDs. */
export function mapSessionsListToRag(data: TrainerSessionWireData[]): string {
  const lines = ['# Trainer Coaching Sessions', `Total: ${data.length}`, ''];
  if (data.length === 0) {
    lines.push('No coaching sessions scheduled for the selected filters.');
    return lines.join('\n');
  }
  for (const session of data) {
    lines.push(`- **${session.title}** (${session.status}) | ${session.sessionDate} ${session.time} | ${session.duration}`);
  }
  return lines.join('\n');
}

/** Renders trainer-assigned session members with masked phone numbers. */
export function mapSessionMembersToRag(data: TrainerSessionMemberWireData[]): string {
  const lines = ['# Trainer Session Members', `Total: ${data.length}`, ''];
  if (data.length === 0) {
    lines.push('No members assigned to this trainer.');
    return lines.join('\n');
  }
  for (const m of data) {
    const phone = m.phone ? ` | ${maskPhone(m.phone)}` : '';
    const rem = m.remainingSessions !== undefined ? ` | Remaining: ${m.remainingSessions}` : '';
    lines.push(`- ${m.name}${phone}${rem}`);
  }
  return lines.join('\n');
}

/** Renders booking requests list as Markdown. */
export function mapBookingRequestsToRag(data: TrainerBookingRequestWireData[]): string {
  const lines = ['# Pending Booking Requests', `Total: ${data.length}`, ''];
  if (data.length === 0) {
    lines.push('No pending booking requests.');
    return lines.join('\n');
  }
  for (const req of data) {
    lines.push(`- ${req.clientName} | ${req.preferredDate} ${req.preferredTime} | ${req.sessionType}`);
  }
  return lines.join('\n');
}
