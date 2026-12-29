import { replayTrainerMockMutation, resetTrainerMockMutationReplays } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/mocks/utils/TrainerOperationsLeaveRequestsIdempotentMockResponse';
import { StatusCodes } from 'http-status-codes';
import { env } from '@/config/env';
import { http, HttpResponse, delay } from 'msw';

import { TRAINER_SCHEDULE_STATUS } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsScheduleConstants';
import { TRAINER_SCHEDULE_MOCK_AVAILABILITY, TRAINER_SCHEDULE_MOCK_LEAVES } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/mocks/fixtures/TrainerOperationsLeaveRequestsScheduleMockData';
import {
  TrainerScheduleCreateLeaveDtoSchema,
  TrainerScheduleWeeklyAvailabilityArraySchema,
} from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/schemas/TrainerOperationsLeaveRequestsScheduleDomainSchemas';
import { TRAINER_OPERATIONS_LEAVE_REQUESTS_API } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/config/trainer_operations_leave_requests.url_config';

const trainerMockJson = (body: unknown, init?: Parameters<typeof HttpResponse.json>[1]) => {
  if (!body || typeof body !== 'object' || !('success' in body)) return HttpResponse.json(body as Parameters<typeof HttpResponse.json>[0], init);
  const response = body as Record<string, unknown>;
  const success = response.success === true;
  const statusCode = init?.status ?? StatusCodes.BAD_REQUEST;
  return HttpResponse.json({
    ...response,
    requestId: typeof response.requestId === 'string' ? response.requestId : crypto.randomUUID(),
    ...(!success ? {
      data: null,
      error: typeof response.error === 'string' ? response.error : `MOCK_HTTP_${statusCode}`,
      errorCode: typeof response.errorCode === 'string' ? response.errorCode : `MOCK_HTTP_${statusCode}`,
      statusCode,
    } : {}),
  }, { ...init, status: success ? init?.status : statusCode });
};

const BASE = env.NEXT_PUBLIC_API_URL;
const MOCK_DELAY_MS = 250;

let currentAvailability = [...TRAINER_SCHEDULE_MOCK_AVAILABILITY];
let currentLeaves = [...TRAINER_SCHEDULE_MOCK_LEAVES];
let sequence = 0;

/** Resets mutable leave-request mock collections and replay cache between tests. */
export function resetTrainerScheduleMockData(): void {
  currentAvailability = [...TRAINER_SCHEDULE_MOCK_AVAILABILITY];
  currentLeaves = [...TRAINER_SCHEDULE_MOCK_LEAVES];
  sequence = 0;
  resetTrainerMockMutationReplays();
}

export const TrainerScheduleMockHandlers = [
  http.get(`${BASE}${TRAINER_OPERATIONS_LEAVE_REQUESTS_API.SCHEDULE}`, async () => {
    await delay(MOCK_DELAY_MS);
    return trainerMockJson({ success: true, message: 'Schedule fetched successfully', data: { availability: currentAvailability, leaves: currentLeaves } });
  }),

  http.patch(`${BASE}${TRAINER_OPERATIONS_LEAVE_REQUESTS_API.AVAILABILITY}`, async ({ request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(MOCK_DELAY_MS);
      const parsedData = TrainerScheduleWeeklyAvailabilityArraySchema.safeParse(await request.json());
      if (!parsedData.success) {
        return trainerMockJson(
          {
            success: false,
            message: 'Invalid availability payload.',
            data: null,
            error: 'VALIDATION_ERROR',
            errorCode: 'VALIDATION.DTO.FAILED',
            validationErrors: parsedData.error.issues.map((issue) => ({
              field: issue.path.join('.') || 'availability',
              message: issue.message,
            })),
          },
          { status: StatusCodes.BAD_REQUEST },
        );
      }
      currentAvailability = [...parsedData.data];
      return trainerMockJson({ success: true, message: 'Availability updated successfully', data: currentAvailability });
    });
  }),

  http.post(`${BASE}${TRAINER_OPERATIONS_LEAVE_REQUESTS_API.LEAVES}`, async ({ request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(MOCK_DELAY_MS);
      const parsedData = TrainerScheduleCreateLeaveDtoSchema.safeParse(await request.json());
      if (!parsedData.success) {
        return trainerMockJson(
          {
            success: false,
            message: 'Invalid leave payload.',
            data: null,
            error: 'VALIDATION_ERROR',
            errorCode: 'VALIDATION.DTO.FAILED',
            validationErrors: parsedData.error.issues.map((issue) => ({
              field: issue.path.join('.') || 'leave',
              message: issue.message,
            })),
          },
          { status: StatusCodes.BAD_REQUEST },
        );
      }
      const newLeave = {
        ...parsedData.data,
        id: `LR-${Date.now()}-${++sequence}`,
        trainerId: 'TR-101',
        status: TRAINER_SCHEDULE_STATUS.PENDING,
        createdAt: new Date().toISOString(),
      };
      currentLeaves = [newLeave, ...currentLeaves];
      return trainerMockJson(
        { success: true, message: 'Leave request submitted successfully', data: newLeave },
        { status: StatusCodes.CREATED },
      );
    });
  }),

  http.delete(`${BASE}${TRAINER_OPERATIONS_LEAVE_REQUESTS_API.LEAVES}/:id`, async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(MOCK_DELAY_MS);
      const exists = currentLeaves.some((leave) => leave.id === params.id);
      if (!exists) {
        return trainerMockJson(
          {
            success: false,
            message: 'Leave request not found.',
            data: null,
            error: 'NOT_FOUND',
            errorCode: 'TRAINER_LEAVES.LEAVE.NOT_FOUND',
          },
          { status: StatusCodes.NOT_FOUND },
        );
      }
      currentLeaves = currentLeaves.filter((leave) => leave.id !== params.id);
      return trainerMockJson({ success: true, message: 'Leave request withdrawn successfully', data: null });
    });
  }),
];
