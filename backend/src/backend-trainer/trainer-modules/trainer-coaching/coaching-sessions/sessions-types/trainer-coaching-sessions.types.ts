// RESPONSIBILITY: Strict TypeScript types for trainer coaching sessions rows, domain models, wire DTOs, and envelopes (Rules 3, 59, 62).
// FLOW: Repository rows -> Domain -> Mapper -> Wire DTOs / ApiSuccess envelopes.

import type {
  TRAINER_SESSION_DB_STATUSES,
  TRAINER_SESSION_FILTERS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-constants/trainer-coaching-sessions.constants';

export type TrainerSessionDbStatus = (typeof TRAINER_SESSION_DB_STATUSES)[number];
export type TrainerSessionFilter = (typeof TRAINER_SESSION_FILTERS)[number];
export type TrainerSessionWireStatus = 'Upcoming' | 'Completed' | 'No Show';

/** Raw SQL row selected from TENANT_DB.coaching_sessions joined with members. */
export interface RawTrainerSessionRow {
  id: string;
  branch_id: string;
  member_id: string;
  member_name: string;
  member_phone: string | null;
  trainer_staff_id: string;
  scheduled_at: Date | string;
  duration_minutes: number;
  status: string;
  notes: string | null;
}

/** Raw SQL row for trainer staff lookup. */
export interface RawTrainerSessionStaffRow {
  id: string;
  full_name: string;
  primary_branch_id: string | null;
}

/** Raw SQL row for trainer-assigned members with PT session balance. */
export interface RawTrainerSessionMemberRow {
  id: string;
  full_name: string;
  phone: string | null;
  remaining_sessions: number | null;
  total_sessions: number | null;
}

/** Wire member item matching FE TrainerSessionsTrainerSessionMemberSchema 1:1. */
export interface TrainerSessionMemberWireData {
  id: string;
  name: string;
  phone?: string;
  remainingSessions?: number;
  totalSessions?: number;
  isPtExhausted?: boolean;
}

/** Wire session item matching FE TrainerSessionsTrainerSessionSchema 1:1. */
export interface TrainerSessionWireData {
  id: string;
  title: string;
  type: 'PT' | 'Group';
  time: string;
  sessionDate: string;
  duration: string;
  status: TrainerSessionWireStatus;
  attendees: number;
  member?: string;
  isOnline: boolean;
  enrolledMembers: TrainerSessionMemberWireData[];
  trainerNotes?: string;
}

/** Wire booking request item matching FE TrainerSessionsBookingRequestSchema 1:1. */
export interface TrainerBookingRequestWireData {
  id: string;
  clientName: string;
  preferredDate: string;
  preferredTime: string;
  sessionType: string;
  notes: string;
}

/** Simple envelope payload consumed by ResponseInterceptor. */
export interface TrainerSessionSimpleResult<T> {
  message: string;
  data: T;
}

/** Canonical command envelope. */
export type TrainerSessionCommandEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

/** Command outcome carrying HTTP status and replay flag. */
export interface TrainerSessionCommandOutcome<T> {
  statusCode: number;
  replayed: boolean;
  body: TrainerSessionCommandEnvelope<T>;
}
