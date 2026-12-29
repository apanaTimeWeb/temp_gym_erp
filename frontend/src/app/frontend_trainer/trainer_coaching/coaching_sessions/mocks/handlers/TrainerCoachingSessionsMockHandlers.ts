import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse, delay } from 'msw';

import { replayTrainerMockMutation, resetTrainerMockMutationReplays } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/mocks/utils/TrainerCoachingSessionsIdempotentMockResponse';

import { TRAINER_SESSIONS_ALL_SESSION_FILTER, TRAINER_SESSIONS_SESSION_STATUS, TRAINER_SESSIONS_SESSION_TYPE } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/TrainerCoachingSessionsConstants';

import { TRAINER_SESSIONS_MOCK_TRAINER_SESSIONS, TRAINER_SESSIONS_MOCK_TRAINER_SESSION_MEMBERS, TRAINER_SESSIONS_MOCK_BOOKING_REQUESTS } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/mocks/fixtures/TrainerCoachingSessionsMockData';

import { TrainerSessionsCreateSessionDtoSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/schemas/TrainerCoachingSessionsDomainSchemas';

import { TrainerSessionsEditFormSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/schemas/TrainerCoachingSessionsEditSchema';

import { TRAINER_COACHING_SESSIONS_API } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/trainer_coaching_sessions.url_config';

/** Canonical mock transport envelope; keep feature DTO shape and verified status codes. */
const trainerMockJson = (body: unknown, init?: Parameters<typeof HttpResponse.json>[1]) => {
  if (!body || typeof body !== 'object' || !('success' in body)) return HttpResponse.json(body as Parameters<typeof HttpResponse.json>[0], init);
  const response = body as Record<string, unknown>;
  const success = response.success === true;
  const statusCode = init?.status ?? StatusCodes.BAD_REQUEST;
  const defaultError = statusCode === StatusCodes.NOT_FOUND ? 'Not Found' : 'Bad Request';
  return HttpResponse.json({
    ...response,
    requestId: typeof response.requestId === 'string' ? response.requestId : crypto.randomUUID(),
    ...(!success ? {
      data: null,
      error: typeof response.error === 'string' ? response.error : defaultError,
      errorCode: typeof response.errorCode === 'string' ? response.errorCode : `MOCK_HTTP_${statusCode}`,
      statusCode,
    } : {}),
  }, { ...init, status: success ? (init?.status ?? StatusCodes.OK) : statusCode });
};

const toValidationErrors = (issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>) =>
  issues.map((issue) => ({ field: issue.path.map(String).join('.') || 'payload', message: issue.message }));

const MOCK_DELAY_MS = 300;
const createInitialSessionsDB = () => TRAINER_SESSIONS_MOCK_TRAINER_SESSIONS.map((session) => ({ ...session, enrolledMembers: session.enrolledMembers ? session.enrolledMembers.map((member) => ({ ...member })) : [] }));
const createInitialBookingRequestsDB = () => TRAINER_SESSIONS_MOCK_BOOKING_REQUESTS.map((req) => ({ ...req }));
let sessionsDB = createInitialSessionsDB();
let bookingRequestsDB = createInitialBookingRequestsDB();

/** Resets mutable fixture state between isolated tests without affecting in-flow mutation behavior. */
export function resetTrainerSessionsMockData(): void {
  sessionsDB = createInitialSessionsDB();
  bookingRequestsDB = createInitialBookingRequestsDB();
  resetTrainerMockMutationReplays();
}

export const TrainerSessionsMockHandlers = [
  http.get(`*${TRAINER_COACHING_SESSIONS_API.MEMBERS}`, async () => { await delay(250); return trainerMockJson({ success: true, message: 'Session members loaded.', data: TRAINER_SESSIONS_MOCK_TRAINER_SESSION_MEMBERS }); }),
  http.get(`*${TRAINER_COACHING_SESSIONS_API.LIST}`, async ({ request }) => { await delay(300); const params = new URL(request.url).searchParams; const date = params.get('date'); const filter = params.get('filter'); const filtered = sessionsDB.filter((session) => (date ? session.sessionDate === date : true) && (filter && filter !== TRAINER_SESSIONS_ALL_SESSION_FILTER ? session.type === filter : true)); return trainerMockJson({ success: true, message: 'Sessions loaded.', data: filtered }); }),
  http.post(`*${TRAINER_COACHING_SESSIONS_API.CREATE}`, async ({ request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(400);
      const parsed = TrainerSessionsCreateSessionDtoSchema.safeParse(await request.json());
      if (!parsed.success) {
        return trainerMockJson({ success: false, message: 'Invalid session payload.', error: 'Bad Request', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: toValidationErrors(parsed.error.issues), data: null }, { status: StatusCodes.BAD_REQUEST });
      }
      const dto = parsed.data;
      const newSession = { id: `s-${Date.now()}`, title: dto.type === 'PT' ? 'PT Session' : 'Group Session', type: dto.type, sessionDate: dto.date, time: dto.time, duration: dto.duration, status: TRAINER_SESSIONS_SESSION_STATUS.UPCOMING, attendees: 0, isOnline: false, member: dto.memberId || undefined, location: dto.location, room: dto.room, enrolledMembers: dto.type === TRAINER_SESSIONS_SESSION_TYPE.GROUP ? [...TRAINER_SESSIONS_MOCK_TRAINER_SESSION_MEMBERS] : TRAINER_SESSIONS_MOCK_TRAINER_SESSION_MEMBERS.filter((member) => member.id === dto.memberId) };
      sessionsDB = [...sessionsDB, newSession];
      return trainerMockJson({ success: true, message: 'Session created.', data: newSession }, { status: StatusCodes.CREATED });
    });
  }),
  http.patch('*/api/v1/trainer/trainer_sessions/:id', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(350);
      const index = sessionsDB.findIndex((s) => s.id === params.id);
      if (index === -1) return trainerMockJson({ success: false, message: 'Session not found.', errorCode: 'TRAINER_SESSIONS.ITEM.NOT_FOUND', data: null }, { status: StatusCodes.NOT_FOUND });
      const parsedBody = TrainerSessionsEditFormSchema.partial().safeParse(await request.json());
      if (!parsedBody.success) {
        return trainerMockJson({ success: false, message: 'Invalid session update payload.', error: 'Bad Request', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: toValidationErrors(parsedBody.error.issues), data: null }, { status: StatusCodes.BAD_REQUEST });
      }
      const current = sessionsDB[index]!;
      sessionsDB[index] = { ...current, ...parsedBody.data };
      return trainerMockJson({ success: true, message: 'Session updated.', data: sessionsDB[index] });
    });
  }),
  http.delete('*/api/v1/trainer/trainer_sessions/:id', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(MOCK_DELAY_MS);
      const index = sessionsDB.findIndex((s) => s.id === params.id);
      if (index === -1) return trainerMockJson({ success: false, message: 'Session not found', errorCode: 'TRAINER_SESSIONS.ITEM.NOT_FOUND', data: null }, { status: StatusCodes.NOT_FOUND });
      sessionsDB = sessionsDB.filter((s) => s.id !== params.id);
      return trainerMockJson({ success: true, message: 'Session cancelled successfully', data: null });
    });
  }),
  http.post('*/api/v1/trainer/trainer_sessions/:id/attendance', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(300);
      const index = sessionsDB.findIndex((s) => s.id === params.id);
      if (index === -1) return trainerMockJson({ success: false, message: 'Session not found.', errorCode: 'TRAINER_SESSIONS.ITEM.NOT_FOUND', data: null }, { status: StatusCodes.NOT_FOUND });

      const rawBody = await request.text();
      if (!rawBody.trim()) {
        sessionsDB[index] = { ...sessionsDB[index]!, status: TRAINER_SESSIONS_SESSION_STATUS.NO_SHOW };
        return trainerMockJson({ success: true, message: 'Session marked as No Show successfully', data: null });
      }

      let body: { memberIds?: unknown };
      try {
        body = JSON.parse(rawBody) as { memberIds?: unknown };
      } catch {
        return trainerMockJson({ success: false, message: 'Invalid attendance payload.', error: 'Bad Request', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'body', message: 'Invalid JSON payload' }], data: null }, { status: StatusCodes.BAD_REQUEST });
      }

      if (!Array.isArray(body.memberIds) || body.memberIds.some((memberId) => typeof memberId !== 'string')) {
        return trainerMockJson({ success: false, message: 'Invalid attendance payload.', error: 'Bad Request', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'memberIds', message: 'memberIds must be an array of strings' }], data: null }, { status: StatusCodes.BAD_REQUEST });
      }

      const memberIds = body.memberIds as string[];
      const enrolled = sessionsDB[index]!.enrolledMembers ?? [];
      const checked = enrolled.filter((member) => memberIds.includes(member.id));
      sessionsDB[index] = { ...sessionsDB[index]!, attendees: checked.length, enrolledMembers: enrolled };
      return trainerMockJson({ success: true, message: 'Attendance marked.', data: null });
    });
  }),
  http.get(`*${TRAINER_COACHING_SESSIONS_API.BOOKING_REQUESTS}`, async () => {
    await delay(MOCK_DELAY_MS);
    return trainerMockJson({ success: true, message: 'Booking requests loaded.', data: bookingRequestsDB });
  }),
  http.post('*/api/v1/trainer/trainer_sessions/booking-requests/:id/accept', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(MOCK_DELAY_MS);
      const exists = bookingRequestsDB.some((req) => req.id === params.id);
      if (!exists) return trainerMockJson({ success: false, message: 'Booking request not found.', errorCode: 'TRAINER_SESSIONS.BOOKING_REQUEST.NOT_FOUND', data: null }, { status: StatusCodes.NOT_FOUND });
      bookingRequestsDB = bookingRequestsDB.filter((req) => req.id !== params.id);
      return trainerMockJson({ success: true, message: 'Booking request accepted.', data: null });
    });
  }),
  http.post('*/api/v1/trainer/trainer_sessions/booking-requests/:id/decline', async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(MOCK_DELAY_MS);
      const exists = bookingRequestsDB.some((req) => req.id === params.id);
      if (!exists) return trainerMockJson({ success: false, message: 'Booking request not found.', errorCode: 'TRAINER_SESSIONS.BOOKING_REQUEST.NOT_FOUND', data: null }, { status: StatusCodes.NOT_FOUND });
      bookingRequestsDB = bookingRequestsDB.filter((req) => req.id !== params.id);
      return trainerMockJson({ success: true, message: 'Booking request declined.', data: null });
    });
  }),
];
