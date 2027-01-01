import { z } from 'zod';

import { apiFetch } from '@/lib/api';

import { TrainerInfrastructureApiResponseSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/schemas/TrainerCoachingProgressComparisonTrainerInfrastructureApiResponseSchema';

import { TrainerProgressTrackingProgressEntrySchema } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/schemas/TrainerCoachingProgressComparisonProgressTrackingDomainSchemas';

import { TrainerProgressTrackingProgressMemberBasicSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/schemas/TrainerCoachingProgressComparisonProgressTrackingDomainSchemas';

import { TrainerProgressTrackingProgressSummarySchema } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/schemas/TrainerCoachingProgressComparisonProgressTrackingDomainSchemas';

import { TrainerProgressTrackingEntriesResponseSchema } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/schemas/TrainerCoachingProgressComparisonProgressTrackingEntriesResponseSchema';

import { TRAINER_COACHING_PROGRESS_COMPARISON_API } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/config/trainer_coaching_progress_comparison.url_config';

import type { TrainerProgressTrackingEntriesResponse } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingProgressComparisonProgressTrackingEntriesResponse';

import type { TrainerProgressTrackingEntriesQueryParams } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingProgressComparisonProgressTrackingQueryTypes';

import type { 
  TrainerProgressTrackingComparisonMemberSnapshot,
  TrainerProgressTrackingProgressEntry, 
  TrainerProgressTrackingProgressSummary, 
  TrainerProgressTrackingCreateProgressEntryDto, 
  TrainerProgressTrackingProgressMemberBasic,
} from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingProgressComparisonProgressTrackingTypes';

/** @deprecated Dormant legacy path retained only for backwards-compatible non-active helpers (Zero Feature Eviction). */
const LEGACY_PROGRESS_TRACKING_BASE = '/api/v1/trainer/trainer_progress_tracking';

export const TrainerProgressComparisonSnapshotSchema = z.object({
  memberId: z.string(),
  memberName: z.string(),
  latestWeightKg: z.number().nullable(),
  latestBmi: z.number().nullable(),
  latestBodyFatPercent: z.number().nullable(),
  latestMuscleMassKg: z.number().nullable(),
  weightChangeKg: z.number().nullable(),
  bodyFatChange: z.number().nullable(),
  muscleMassChange: z.number().nullable(),
  totalEntries: z.number().int().nonnegative(),
  trend: z.enum(['improving', 'plateau', 'declining', 'insufficient']),
});

export class TrainerProgressComparisonApiError extends Error {
  constructor(message: string, readonly errorCode: string, readonly statusCode: number) {
    super(message);
    this.name = 'TrainerProgressComparisonApiError';
  }
}

/** Fetches eligible trainer-assigned comparison members from the 1:1 owned backend endpoint. */
export async function fetchTrainerProgressTrackingProgressMembers(): Promise<TrainerProgressTrackingProgressMemberBasic[]> {
  const raw = await apiFetch<unknown>(TRAINER_COACHING_PROGRESS_COMPARISON_API.MEMBERS);
  const response = TrainerInfrastructureApiResponseSchema(z.array(TrainerProgressTrackingProgressMemberBasicSchema)).parse(raw);
  if (!response.success) throw new TrainerProgressComparisonApiError(response.message, response.errorCode, response.statusCode);
  return z.array(TrainerProgressTrackingProgressMemberBasicSchema).parse(response.data);
}

/** Fetches side-by-side comparison snapshots in a single batched call (1:1 owned BE endpoint, zero N+1). */
export async function fetchTrainerProgressComparisonSnapshots(
  memberIds: string[],
): Promise<TrainerProgressTrackingComparisonMemberSnapshot[]> {
  const params = new URLSearchParams({ memberIds: memberIds.join(',') });
  const raw = await apiFetch<unknown>(`${TRAINER_COACHING_PROGRESS_COMPARISON_API.SNAPSHOTS}?${params.toString()}`);
  const response = TrainerInfrastructureApiResponseSchema(z.array(TrainerProgressComparisonSnapshotSchema)).parse(raw);
  if (!response.success) throw new TrainerProgressComparisonApiError(response.message, response.errorCode, response.statusCode);
  return z.array(TrainerProgressComparisonSnapshotSchema).parse(response.data);
}

/** @deprecated Dormant legacy helper retained under Zero Feature Eviction; not called by active comparison screen. */
export async function fetchTrainerProgressTrackingProgressEntries({ memberId, page, limit, sortBy, sortDirection }: TrainerProgressTrackingEntriesQueryParams): Promise<TrainerProgressTrackingEntriesResponse> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit), sortBy, sortDirection });
  const raw = await apiFetch<unknown>(`${LEGACY_PROGRESS_TRACKING_BASE}/${encodeURIComponent(memberId)}/entries?${params.toString()}`);
  const schema = TrainerInfrastructureApiResponseSchema(TrainerProgressTrackingEntriesResponseSchema);
  const response = schema.parse(raw);
  if (!response.success) throw new TrainerProgressComparisonApiError(response.message, response.errorCode, response.statusCode);
  return { entries: response.data.entries, total: response.data.total, page: response.data.page, limit: response.data.limit };
}

/** @deprecated Dormant legacy helper retained under Zero Feature Eviction; not called by active comparison screen. */
export async function fetchTrainerProgressTrackingProgressSummary(memberId: string): Promise<TrainerProgressTrackingProgressSummary> {
  const raw = await apiFetch<unknown>(`${LEGACY_PROGRESS_TRACKING_BASE}/${encodeURIComponent(memberId)}/summary`);
  const response = TrainerInfrastructureApiResponseSchema(TrainerProgressTrackingProgressSummarySchema).parse(raw);
  if (!response.success) throw new TrainerProgressComparisonApiError(response.message, response.errorCode, response.statusCode);
  return TrainerProgressTrackingProgressSummarySchema.parse(response.data);
}

/** @deprecated Dormant legacy helper retained under Zero Feature Eviction; not called by active comparison screen. */
export async function createTrainerProgressTrackingProgressEntry(memberId: string, dto: TrainerProgressTrackingCreateProgressEntryDto, idempotencyKey: string): Promise<{ data: TrainerProgressTrackingProgressEntry; message: string }> {
  const raw = await apiFetch<unknown>(`${LEGACY_PROGRESS_TRACKING_BASE}/${encodeURIComponent(memberId)}/entries`, {
    method: 'POST',
    body: JSON.stringify(dto), headers: { 'Idempotency-Key': idempotencyKey }
});
  const response = TrainerInfrastructureApiResponseSchema(TrainerProgressTrackingProgressEntrySchema).parse(raw);
  if (!response.success) throw new TrainerProgressComparisonApiError(response.message, response.errorCode, response.statusCode);
  return { data: response.data, message: response.message };
}

/** @deprecated Dormant legacy helper retained under Zero Feature Eviction; not called by active comparison screen. */
export async function updateTrainerProgressTrackingProgressEntry(memberId: string, entryId: string, dto: Partial<TrainerProgressTrackingCreateProgressEntryDto>, idempotencyKey: string): Promise<{ data: TrainerProgressTrackingProgressEntry; message: string }> {
  const raw = await apiFetch<unknown>(`${LEGACY_PROGRESS_TRACKING_BASE}/${encodeURIComponent(memberId)}/entries/${encodeURIComponent(entryId)}`, {
    method: 'PATCH',
    body: JSON.stringify(dto), headers: { 'Idempotency-Key': idempotencyKey }
});
  const response = TrainerInfrastructureApiResponseSchema(TrainerProgressTrackingProgressEntrySchema).parse(raw);
  if (!response.success) throw new TrainerProgressComparisonApiError(response.message, response.errorCode, response.statusCode);
  return { data: response.data, message: response.message };
}

/** @deprecated Dormant legacy helper retained under Zero Feature Eviction; not called by active comparison screen. */
export async function deleteTrainerProgressTrackingProgressEntry(memberId: string, entryId: string, idempotencyKey: string): Promise<{ message: string }> {
  const raw = await apiFetch<unknown>(`${LEGACY_PROGRESS_TRACKING_BASE}/${encodeURIComponent(memberId)}/entries/${encodeURIComponent(entryId)}`, {
    method: 'DELETE', headers: { 'Idempotency-Key': idempotencyKey }
});
  const response = TrainerInfrastructureApiResponseSchema(z.null()).parse(raw);
  if (!response.success) throw new TrainerProgressComparisonApiError(response.message, response.errorCode, response.statusCode);
  return { message: response.message };
}
