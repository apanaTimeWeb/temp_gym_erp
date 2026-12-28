// RESPONSIBILITY: Maps TENANT_DB.coaching_sessions rows to FE-parity wire DTOs without exposing internal columns (Rules 56, 82A, 95).
// FLOW: Repository row -> mapSessionRowToWire -> Controller response.

import { toWireSessionStatus } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-domain/trainer-coaching-sessions.domain';

import type {
  RawTrainerSessionMemberRow,
  RawTrainerSessionRow,
  TrainerSessionMemberWireData,
  TrainerSessionWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';

function toUtcDateAndTime(value: Date | string): { sessionDate: string; time: string } {
  const dt = value instanceof Date ? value : new Date(value);
  const iso = Number.isNaN(dt.getTime()) ? new Date().toISOString() : dt.toISOString();
  return { sessionDate: iso.slice(0, 10), time: iso.slice(11, 16) };
}

/** Maps raw coaching_sessions + member join row into FE TrainerSessionsTrainerSessionSchema shape. */
export function mapSessionRowToWire(row: RawTrainerSessionRow): TrainerSessionWireData {
  const { sessionDate, time } = toUtcDateAndTime(row.scheduled_at);
  const status = toWireSessionStatus(row.status);
  const memberEntry: TrainerSessionMemberWireData = {
    id: row.member_id,
    name: row.member_name,
    ...(row.member_phone ? { phone: row.member_phone } : {}),
  };
  return {
    id: row.id,
    title: `PT - ${row.member_name}`,
    type: 'PT',
    time,
    sessionDate,
    duration: `${row.duration_minutes} min`,
    status,
    attendees: status === 'Completed' ? 1 : 0,
    member: row.member_name,
    isOnline: false,
    enrolledMembers: [memberEntry],
    ...(row.notes ? { trainerNotes: row.notes } : {}),
  };
}

/** Maps raw trainer-assigned member row with PT package remaining counts. */
export function mapSessionMemberRowToWire(row: RawTrainerSessionMemberRow): TrainerSessionMemberWireData {
  const remaining = row.remaining_sessions ?? undefined;
  const total = row.total_sessions ?? undefined;
  return {
    id: row.id,
    name: row.full_name,
    ...(row.phone ? { phone: row.phone } : {}),
    ...(remaining !== undefined ? { remainingSessions: remaining } : {}),
    ...(total !== undefined ? { totalSessions: total } : {}),
    ...(remaining !== undefined ? { isPtExhausted: remaining <= 0 } : {}),
  };
}
