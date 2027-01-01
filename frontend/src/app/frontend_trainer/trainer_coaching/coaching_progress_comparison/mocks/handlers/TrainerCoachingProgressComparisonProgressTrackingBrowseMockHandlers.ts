import { StatusCodes } from 'http-status-codes';

import { delay, http, HttpResponse } from 'msw';

import { TRAINER_PROGRESS_TRACKING_GOAL_STATUS } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonProgressTrackingConstants';

import { TRAINER_COACHING_PROGRESS_COMPARISON_API } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/config/trainer_coaching_progress_comparison.url_config';

import { TrainerProgressTrackingComparisonSnapshotBuilder } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonProgressTrackingComparisonSnapshotBuilder';

import { getTrainerProgressTrackingMockProgress } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/mocks/handlers/TrainerCoachingProgressComparisonProgressTrackingMockState';

import { TRAINER_PROGRESS_TRACKING_MOCK_PROGRESS_MEMBERS } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/mocks/fixtures/TrainerCoachingProgressComparisonProgressTrackingMockData';

import type { TrainerProgressTrackingPaginationMeta, TrainerProgressTrackingProgressEntry } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingProgressComparisonProgressTrackingTypes';

/** Canonical mock transport envelope; keep feature DTO shape and verified status codes. */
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
      error: typeof response.error === 'string' ? response.error : (typeof response.message === 'string' ? response.message : 'Mock request failed'),
      errorCode: typeof response.errorCode === 'string' ? response.errorCode : `MOCK_HTTP_${statusCode}`,
      statusCode,
    } : {}),
  }, { ...init, status: success ? init?.status : statusCode });
};

const MOCK_DELAY_MS = 20;
const PROGRESS_DEFAULT_LIMIT = 10;

const response = <T,>(data: T, message: string, meta?: TrainerProgressTrackingPaginationMeta) =>
  trainerMockJson({ success: true, message, data, ...(meta ? { meta } : {}) });

export const TrainerProgressTrackingBrowseMockHandlers = [
  http.get(`*${TRAINER_COACHING_PROGRESS_COMPARISON_API.MEMBERS}`, async () => {
    await delay(MOCK_DELAY_MS);
    return response(TRAINER_PROGRESS_TRACKING_MOCK_PROGRESS_MEMBERS, 'Comparison members loaded.');
  }),

  http.get(`*${TRAINER_COACHING_PROGRESS_COMPARISON_API.SNAPSHOTS}`, async ({ request }) => {
    await delay(MOCK_DELAY_MS);
    const rawIds = new URL(request.url).searchParams.get('memberIds') ?? '';
    const memberIds = Array.from(new Set(rawIds.split(',').map((s) => s.trim()).filter(Boolean)));
    if (memberIds.length === 0 || memberIds.length > 10) {
      return trainerMockJson(
        {
          success: false,
          message: 'Provide between 1 and 10 valid member IDs.',
          data: null,
          error: 'Bad Request',
          errorCode: 'TRAINER_COMPARISON.FIELD.INVALID_MEMBER_IDS',
          validationErrors: [{ field: 'memberIds', message: 'Provide between 1 and 10 valid member IDs.' }],
        },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const allEntries = getTrainerProgressTrackingMockProgress();
    const snapshots = memberIds.map((memberId) => {
      const memberName = TRAINER_PROGRESS_TRACKING_MOCK_PROGRESS_MEMBERS.find((m) => m.id === memberId)?.name ?? memberId;
      const memberEntries = allEntries.filter((entry) => entry.memberId === memberId);
      return TrainerProgressTrackingComparisonSnapshotBuilder(memberId, memberName, memberEntries);
    });
    return response(snapshots, 'Comparison snapshots loaded.');
  }),

  http.get('*/api/v1/trainer/trainer_progress_tracking/:memberId/entries', async ({ params, request }) => {
    await delay(MOCK_DELAY_MS);
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1'));
    const limit = Math.max(1, Number(url.searchParams.get('limit') ?? String(PROGRESS_DEFAULT_LIMIT)));
    const sortBy = url.searchParams.get('sortBy') ?? 'date';
    const sortDirection = url.searchParams.get('sortDirection') === 'asc' ? 'asc' : 'desc';
    const filtered = getTrainerProgressTrackingMockProgress().filter((entry) => entry.memberId === params.memberId);
    filtered.sort((left, right) => {
      const leftValue = left[sortBy as keyof TrainerProgressTrackingProgressEntry];
      const rightValue = right[sortBy as keyof TrainerProgressTrackingProgressEntry];
      const comparison = String(leftValue ?? '').localeCompare(String(rightValue ?? ''), undefined, { numeric: true });
      return sortDirection === 'asc' ? comparison : -comparison;
    });
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const safePage = totalPages === 0 ? 1 : Math.min(page, totalPages);
    const entries = filtered.slice((safePage - 1) * limit, safePage * limit);
    return response({ entries, total, page: safePage, limit }, 'Progress entries loaded.', { total, page: safePage, limit, totalPages, hasNextPage: totalPages > 0 && safePage < totalPages, hasPrevPage: totalPages > 0 && safePage > 1 });
  }),

  http.get('*/api/v1/trainer/trainer_progress_tracking/:memberId/summary', async ({ params }) => {
    await delay(MOCK_DELAY_MS);
    const entries = getTrainerProgressTrackingMockProgress().filter((entry) => entry.memberId === params.memberId).sort((a, b) => a.date.localeCompare(b.date));
    const firstEntry = entries[0] || null;
    const latestEntry = entries[entries.length - 1] || null;
    const summary = {
      memberId: params.memberId,
      memberName: TRAINER_PROGRESS_TRACKING_MOCK_PROGRESS_MEMBERS.find((member) => member.id === params.memberId)?.name || 'Unknown',
      totalEntries: entries.length,
      latestEntry,
      firstEntry,
      weightChangeKg: firstEntry && latestEntry ? latestEntry.weightKg - firstEntry.weightKg : 0,
      bmiChange: firstEntry && latestEntry ? latestEntry.bmi - firstEntry.bmi : 0,
      goalStatus: TRAINER_PROGRESS_TRACKING_GOAL_STATUS.ON_TRACK,
    };
    return response(summary, 'Progress summary loaded.');
  }),
];
