// RESPONSIBILITY: Provides strongly typed network calls for Trainer Progress Tracking.
// DATA FLOW: Progress URL contract -> apiFetch -> Zod envelope validation -> TanStack Query hooks.
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/api';
import { TRAINER_COACHING_INDIVIDUAL_PROGRESS_API } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/config/trainer_coaching_individual_progress.url_config';
import {
  TrainerProgressTrackingProgressEntrySchema,
  TrainerProgressTrackingProgressMemberBasicSchema,
  TrainerProgressTrackingProgressSummarySchema,
} from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/schemas/TrainerCoachingIndividualProgressProgressTrackingDomainSchemas';
import { TrainerProgressTrackingEntriesResponseSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/schemas/TrainerCoachingIndividualProgressProgressTrackingEntriesResponseSchema';
import { TrainerInfrastructureApiResponseSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/schemas/TrainerCoachingIndividualProgressTrainerInfrastructureApiResponseSchema';
import type { TrainerProgressTrackingEntriesResponse } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/types/TrainerCoachingIndividualProgressProgressTrackingEntriesResponse';
import type { TrainerProgressTrackingEntriesQueryParams } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/types/TrainerCoachingIndividualProgressProgressTrackingQueryTypes';
import type {
  TrainerProgressTrackingCreateProgressEntryDto,
  TrainerProgressTrackingProgressEntry,
  TrainerProgressTrackingProgressMemberBasic,
  TrainerProgressTrackingProgressSummary,
} from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/types/TrainerCoachingIndividualProgressProgressTrackingTypes';

class TrainerProgressTrackingApiError extends Error {
  constructor(message: string, readonly errorCode: string, readonly statusCode: number) {
    super(message);
    this.name = 'TrainerProgressTrackingApiError';
  }
}

export async function fetchTrainerProgressTrackingProgressMembers(): Promise<TrainerProgressTrackingProgressMemberBasic[]> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_INDIVIDUAL_PROGRESS_API.MEMBERS);
  const response = TrainerInfrastructureApiResponseSchema(z.array(TrainerProgressTrackingProgressMemberBasicSchema)).parse(raw);
  if (!response.success) throw new TrainerProgressTrackingApiError(response.message, response.errorCode, response.statusCode);
  return z.array(TrainerProgressTrackingProgressMemberBasicSchema).parse(response.data);
}

export async function fetchTrainerProgressTrackingProgressEntries({
  memberId,
  page,
  limit,
  sortBy,
  sortDirection,
}: TrainerProgressTrackingEntriesQueryParams): Promise<TrainerProgressTrackingEntriesResponse> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit), sortBy, sortDirection });
  const raw = await apiFetch<ApiResponse<unknown>>(
    `${TRAINER_COACHING_INDIVIDUAL_PROGRESS_API.ENTRIES(memberId)}?${params.toString()}`,
  );
  const response = TrainerInfrastructureApiResponseSchema(TrainerProgressTrackingEntriesResponseSchema).parse(raw);
  if (!response.success) throw new TrainerProgressTrackingApiError(response.message, response.errorCode, response.statusCode);
  return {
    entries: response.data.entries,
    total: response.data.total,
    page: response.data.page,
    limit: response.data.limit,
  };
}

export async function fetchTrainerProgressTrackingProgressSummary(
  memberId: string,
): Promise<TrainerProgressTrackingProgressSummary> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_INDIVIDUAL_PROGRESS_API.SUMMARY(memberId));
  const response = TrainerInfrastructureApiResponseSchema(TrainerProgressTrackingProgressSummarySchema).parse(raw);
  if (!response.success) throw new TrainerProgressTrackingApiError(response.message, response.errorCode, response.statusCode);
  return TrainerProgressTrackingProgressSummarySchema.parse(response.data);
}

export async function createTrainerProgressTrackingProgressEntry(
  memberId: string,
  dto: TrainerProgressTrackingCreateProgressEntryDto,
  idempotencyKey: string,
): Promise<{ data: TrainerProgressTrackingProgressEntry; message: string }> {
  const raw = await apiFetch<ApiResponse<unknown>>(TRAINER_COACHING_INDIVIDUAL_PROGRESS_API.ENTRIES(memberId), {
    method: 'POST',
    body: JSON.stringify(dto),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  const response = TrainerInfrastructureApiResponseSchema(TrainerProgressTrackingProgressEntrySchema).parse(raw);
  if (!response.success) throw new TrainerProgressTrackingApiError(response.message, response.errorCode, response.statusCode);
  return { data: response.data, message: response.message };
}

export async function updateTrainerProgressTrackingProgressEntry(
  memberId: string,
  entryId: string,
  dto: Partial<TrainerProgressTrackingCreateProgressEntryDto>,
  idempotencyKey: string,
): Promise<{ data: TrainerProgressTrackingProgressEntry; message: string }> {
  const raw = await apiFetch<ApiResponse<unknown>>(
    TRAINER_COACHING_INDIVIDUAL_PROGRESS_API.ENTRY_DETAIL(memberId, entryId),
    {
      method: 'PATCH',
      body: JSON.stringify(dto),
      headers: { 'Idempotency-Key': idempotencyKey },
    },
  );
  const response = TrainerInfrastructureApiResponseSchema(TrainerProgressTrackingProgressEntrySchema).parse(raw);
  if (!response.success) throw new TrainerProgressTrackingApiError(response.message, response.errorCode, response.statusCode);
  return { data: response.data, message: response.message };
}

export async function deleteTrainerProgressTrackingProgressEntry(
  memberId: string,
  entryId: string,
  idempotencyKey: string,
): Promise<{ message: string }> {
  const raw = await apiFetch<ApiResponse<unknown>>(
    TRAINER_COACHING_INDIVIDUAL_PROGRESS_API.ENTRY_DETAIL(memberId, entryId),
    {
      method: 'DELETE',
      headers: { 'Idempotency-Key': idempotencyKey },
    },
  );
  const response = TrainerInfrastructureApiResponseSchema(z.null()).parse(raw);
  if (!response.success) throw new TrainerProgressTrackingApiError(response.message, response.errorCode, response.statusCode);
  return { message: response.message };
}
