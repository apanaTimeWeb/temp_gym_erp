// RESPONSIBILITY: Owns Weekly Availability HTTP transport via @/lib/api with Zod envelope validation and typed errors.
import { StatusCodes } from 'http-status-codes';
import { apiFetch } from '@/lib/api';
import { TrainerInfrastructureApiResponseSchema } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/schemas/TrainerOperationsWeeklyAvailabilityTrainerInfrastructureApiResponseSchema';
import {
  TrainerScheduleScheduleResponseSchema,
  TrainerScheduleWeeklyAvailabilityArraySchema,
} from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/schemas/TrainerOperationsWeeklyAvailabilityScheduleDomainSchemas';
import { TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_API } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/config/trainer_operations_weekly_availability.url_config';
import type {
  TrainerScheduleWeeklyAvailability,
  TrainerScheduleScheduleResponse,
} from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/types/TrainerOperationsWeeklyAvailabilityScheduleTypes';

export class TrainerOperationsWeeklyAvailabilityApiError extends Error {
  constructor(
    message: string,
    readonly errorCode: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = 'TrainerOperationsWeeklyAvailabilityApiError';
  }
}

function throwAvailabilityApiFailure(response: unknown, fallbackCode: string): never {
  const failure = response as {
    message?: string;
    errorCode?: string;
    statusCode?: number;
  };
  throw new TrainerOperationsWeeklyAvailabilityApiError(
    failure.message ?? '',
    failure.errorCode ?? fallbackCode,
    failure.statusCode ?? StatusCodes.INTERNAL_SERVER_ERROR,
  );
}

export const TrainerScheduleApi = {
  fetchSchedule: async (): Promise<TrainerScheduleScheduleResponse> => {
    const raw = await apiFetch<unknown>(TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_API.SCHEDULE);
    const response = TrainerInfrastructureApiResponseSchema(TrainerScheduleScheduleResponseSchema).parse(raw);
    if (!response.success || !response.data) throwAvailabilityApiFailure(response, 'AVAILABILITY_FETCH_FAILED');
    return response.data;
  },

  updateAvailability: async (
    data: TrainerScheduleWeeklyAvailability[],
    idempotencyKey: string,
  ): Promise<{ success: boolean; message: string; data: TrainerScheduleWeeklyAvailability[] }> => {
    const raw = await apiFetch<unknown>(TRAINER_OPERATIONS_WEEKLY_AVAILABILITY_API.AVAILABILITY, {
      method: 'PATCH',
      body: JSON.stringify(data),
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    const response = TrainerInfrastructureApiResponseSchema(TrainerScheduleWeeklyAvailabilityArraySchema).parse(raw);
    if (!response.success || !response.data) throwAvailabilityApiFailure(response, 'AVAILABILITY_UPDATE_FAILED');
    return { success: response.success, message: response.message, data: response.data };
  },
};
