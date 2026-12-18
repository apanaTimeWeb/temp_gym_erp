import { z } from 'zod';

import { apiFetch } from '@/lib/api';
import { TrainerInfrastructureApiResponseSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/schemas/TrainerCoachingSessionsTrainerInfrastructureApiResponseSchema';
import { TRAINER_SESSIONS_ALL_SESSION_FILTER } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/TrainerCoachingSessionsConstants';
import { TrainerSessionsTrainerSessionSchema, TrainerSessionsTrainerSessionMemberSchema, TrainerSessionsBookingRequestSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/schemas/TrainerCoachingSessionsDomainSchemas';
import { TRAINER_COACHING_SESSIONS_API } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/trainer_coaching_sessions.url_config';
import type { TrainerSessionsTrainerSession, TrainerSessionsTrainerSessionMember, TrainerSessionsCreateSessionDto, TrainerSessionsSessionFilter } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/types/TrainerCoachingSessionsTypes';
import type { ApiResponse } from '@/lib/api';

class TrainerSessionsApiError extends Error {
  constructor(message: string, readonly errorCode: string, readonly statusCode: number) {
    super(message);
    this.name = 'TrainerSessionsApiError';
  }
}

/**
 * @description Fetches session members using the canonical Sessions response envelope.
 * @dependencies Module-owned URL config, response schema and domain schemas.
 * @edge-case Preserves server error identity instead of parsing a failure's null data as a domain list.
 */
export async function fetchTrainerSessionsTrainerSessionMembers(): Promise<TrainerSessionsTrainerSessionMember[]> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_SESSIONS_API.MEMBERS);
  const response = TrainerInfrastructureApiResponseSchema(z.array(TrainerSessionsTrainerSessionMemberSchema)).parse(raw);
  if (!response.success) throw new TrainerSessionsApiError(response.message, response.errorCode, response.statusCode);
  return z.array(TrainerSessionsTrainerSessionMemberSchema).parse(response.data);
}

/** @description Fetches filtered sessions and preserves canonical API failures for query retry UI. */
export async function fetchTrainerSessions(date: string, filter: TrainerSessionsSessionFilter = TRAINER_SESSIONS_ALL_SESSION_FILTER): Promise<TrainerSessionsTrainerSession[]> {
  const params = new URLSearchParams({ date });
  if (filter !== TRAINER_SESSIONS_ALL_SESSION_FILTER) params.set('filter', filter);
  const raw = await apiFetch<ApiResponse<unknown>>(`${TRAINER_COACHING_SESSIONS_API.LIST}?${params.toString()}`);
  const response = TrainerInfrastructureApiResponseSchema(z.array(TrainerSessionsTrainerSessionSchema)).parse(raw);
  if (!response.success) throw new TrainerSessionsApiError(response.message, response.errorCode, response.statusCode);
  return z.array(TrainerSessionsTrainerSessionSchema).parse(response.data);
}

/** @description Creates a session; only a successful envelope returns domain data. */
export async function createTrainerSessionsTrainerSession(dto: TrainerSessionsCreateSessionDto, idempotencyKey: string): Promise<{ data: TrainerSessionsTrainerSession; message: string }> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_SESSIONS_API.CREATE, {
    method: 'POST', body: JSON.stringify(dto), headers: { 'Idempotency-Key': idempotencyKey },
  });
  const response = TrainerInfrastructureApiResponseSchema(TrainerSessionsTrainerSessionSchema).parse(raw);
  if (!response.success) throw new TrainerSessionsApiError(response.message, response.errorCode, response.statusCode);
  return { data: response.data, message: response.message };
}

/** @description Updates a session; only a successful envelope returns domain data. */
export async function updateTrainerSessionsTrainerSession(id: string, dto: Partial<TrainerSessionsCreateSessionDto>, idempotencyKey: string): Promise<{ data: TrainerSessionsTrainerSession; message: string }> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_SESSIONS_API.UPDATE(id), {
    method: 'PATCH', body: JSON.stringify(dto), headers: { 'Idempotency-Key': idempotencyKey },
  });
  const response = TrainerInfrastructureApiResponseSchema(TrainerSessionsTrainerSessionSchema).parse(raw);
  if (!response.success) throw new TrainerSessionsApiError(response.message, response.errorCode, response.statusCode);
  return { data: response.data, message: response.message };
}

/** @description Cancels a session and rejects a valid unsuccessful envelope. */
export async function cancelTrainerSessionsTrainerSession(id: string, idempotencyKey: string): Promise<{ message: string }> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_SESSIONS_API.CANCEL(id), { method: 'DELETE', headers: { 'Idempotency-Key': idempotencyKey } });
  const response = TrainerInfrastructureApiResponseSchema(z.null()).parse(raw);
  if (!response.success) throw new TrainerSessionsApiError(response.message, response.errorCode, response.statusCode);
  return { message: response.message };
}

/** @description Marks a session no-show and rejects a valid unsuccessful envelope. */
export async function markTrainerSessionsTrainerSessionNoShow(id: string, idempotencyKey: string): Promise<{ message: string }> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_SESSIONS_API.MARK_NO_SHOW(id), { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey } });
  const response = TrainerInfrastructureApiResponseSchema(z.null()).parse(raw);
  if (!response.success) throw new TrainerSessionsApiError(response.message, response.errorCode, response.statusCode);
  return { message: response.message };
}

export interface TrainerSessionsBookingRequestItem {
  id: string;
  clientName: string;
  preferredDate: string;
  preferredTime: string;
  sessionType: string;
  notes: string;
}

/** @description Fetches pending client booking requests from the backend endpoint. */
export async function fetchTrainerSessionsBookingRequests(): Promise<TrainerSessionsBookingRequestItem[]> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_SESSIONS_API.BOOKING_REQUESTS);
  const response = TrainerInfrastructureApiResponseSchema(z.array(TrainerSessionsBookingRequestSchema)).parse(raw);
  if (!response.success) throw new TrainerSessionsApiError(response.message, response.errorCode, response.statusCode);
  return z.array(TrainerSessionsBookingRequestSchema).parse(response.data);
}

/** @description Accepts a client booking request with idempotency key and returns authoritative response. */
export async function acceptTrainerSessionsBookingRequest(id: string, idempotencyKey: string): Promise<{ message: string }> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_SESSIONS_API.ACCEPT_BOOKING_REQUEST(id), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  const response = TrainerInfrastructureApiResponseSchema(z.null()).parse(raw);
  if (!response.success) throw new TrainerSessionsApiError(response.message, response.errorCode, response.statusCode);
  return { message: response.message };
}

/** @description Declines a client booking request with idempotency key and returns authoritative response. */
export async function declineTrainerSessionsBookingRequest(id: string, idempotencyKey: string): Promise<{ message: string }> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_SESSIONS_API.DECLINE_BOOKING_REQUEST(id), {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  const response = TrainerInfrastructureApiResponseSchema(z.null()).parse(raw);
  if (!response.success) throw new TrainerSessionsApiError(response.message, response.errorCode, response.statusCode);
  return { message: response.message };
}

/** @description Marks attendance and rejects a valid unsuccessful envelope. */
export async function markTrainerSessionsTrainerSessionAttendance(id: string, memberIds: string[], idempotencyKey: string): Promise<{ message: string }> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_SESSIONS_API.MARK_ATTENDANCE(id), { method: 'POST', body: JSON.stringify({ memberIds }), headers: { 'Idempotency-Key': idempotencyKey } });
  const response = TrainerInfrastructureApiResponseSchema(z.null()).parse(raw);
  if (!response.success) throw new TrainerSessionsApiError(response.message, response.errorCode, response.statusCode);
  return { message: response.message };
}
