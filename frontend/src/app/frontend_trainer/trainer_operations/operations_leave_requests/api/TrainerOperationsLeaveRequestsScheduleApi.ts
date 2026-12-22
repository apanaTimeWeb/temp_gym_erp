// RESPONSIBILITY: Owns Leave Requests HTTP transport via @/lib/api with Zod envelope validation and typed errors.
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { TrainerInfrastructureApiResponseSchema } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/schemas/TrainerOperationsLeaveRequestsTrainerInfrastructureApiResponseSchema';
import {
  TrainerScheduleLeaveRequestSchema,
  TrainerScheduleScheduleResponseSchema,
  TrainerScheduleWeeklyAvailabilityArraySchema,
} from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/schemas/TrainerOperationsLeaveRequestsScheduleDomainSchemas';
import { TRAINER_OPERATIONS_LEAVE_REQUESTS_API } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/config/trainer_operations_leave_requests.url_config';
import type {
  TrainerScheduleWeeklyAvailability,
  TrainerScheduleLeaveRequest,
  TrainerScheduleCreateLeaveDto,
  TrainerScheduleScheduleResponse,
} from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/types/TrainerOperationsLeaveRequestsScheduleTypes';

export class TrainerOperationsLeaveRequestsApiError extends Error {
  constructor(
    message: string,
    readonly errorCode: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = 'TrainerOperationsLeaveRequestsApiError';
  }
}

function throwLeaveApiFailure(response: unknown, fallbackCode: string): never {
  const failure = response as {
    message?: string;
    errorCode?: string;
    statusCode?: number;
  };
  throw new TrainerOperationsLeaveRequestsApiError(
    failure.message ?? '',
    failure.errorCode ?? fallbackCode,
    failure.statusCode ?? StatusCodes.INTERNAL_SERVER_ERROR,
  );
}

export const TrainerScheduleApi = {
  fetchSchedule: async (): Promise<TrainerScheduleScheduleResponse> => {
    const raw = await apiFetch<unknown>(TRAINER_OPERATIONS_LEAVE_REQUESTS_API.SCHEDULE);
    const response = TrainerInfrastructureApiResponseSchema(TrainerScheduleScheduleResponseSchema).parse(raw);
    if (!response.success) throwLeaveApiFailure(response, 'LEAVE_SCHEDULE_FETCH_FAILED');
    return response.data;
  },

  updateAvailability: async (
    data: TrainerScheduleWeeklyAvailability[],
    idempotencyKey: string,
  ): Promise<{ success: boolean; message: string; data: TrainerScheduleWeeklyAvailability[] }> => {
    const raw = await apiFetch<unknown>(TRAINER_OPERATIONS_LEAVE_REQUESTS_API.AVAILABILITY, {
      method: 'PATCH',
      body: JSON.stringify(data),
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    const response = TrainerInfrastructureApiResponseSchema(TrainerScheduleWeeklyAvailabilityArraySchema).parse(raw);
    if (!response.success) throwLeaveApiFailure(response, 'AVAILABILITY_UPDATE_FAILED');
    return { success: response.success, message: response.message, data: response.data };
  },

  requestLeave: async (
    data: TrainerScheduleCreateLeaveDto,
    idempotencyKey: string,
  ): Promise<{ success: boolean; message: string; data: TrainerScheduleLeaveRequest }> => {
    const raw = await apiFetch<unknown>(TRAINER_OPERATIONS_LEAVE_REQUESTS_API.LEAVES, {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    const response = TrainerInfrastructureApiResponseSchema(TrainerScheduleLeaveRequestSchema).parse(raw);
    if (!response.success) throwLeaveApiFailure(response, 'LEAVE_CREATE_FAILED');
    return { success: response.success, message: response.message, data: response.data };
  },

  withdrawLeave: async (id: string, idempotencyKey: string): Promise<{ success: boolean; message: string }> => {
    const raw = await apiFetch<unknown>(TRAINER_OPERATIONS_LEAVE_REQUESTS_API.LEAVE(id), {
      method: 'DELETE',
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    const response = TrainerInfrastructureApiResponseSchema(z.unknown().optional()).parse(raw);
    if (!response.success) throwLeaveApiFailure(response, 'LEAVE_WITHDRAW_FAILED');
    return { success: response.success, message: response.message };
  },
};
