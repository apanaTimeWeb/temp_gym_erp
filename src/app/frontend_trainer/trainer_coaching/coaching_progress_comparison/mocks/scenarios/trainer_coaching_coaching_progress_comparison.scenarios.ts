import { StatusCodes } from 'http-status-codes';
import { delay, http, HttpResponse } from 'msw';

/** Canonical deterministic MSW scenarios for coaching_progress_comparison. */
import type { TrainerCoachingCoachingProgressComparisonFailureEnvelope, TrainerCoachingCoachingProgressComparisonSuccessEnvelope } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/types/TrainerCoachingCoachingProgressComparisonMockScenarioTypes';

const emptyCollections = <TData,>(value: TData): TData => {
  if (Array.isArray(value)) return [] as unknown as TData;
  if (value === null || typeof value !== 'object') return value;

  const emptyValue = Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, nestedValue]) => {
      if (Array.isArray(nestedValue)) return [key, []];
      if (typeof nestedValue === 'number' && /^(total|count|totalPages|unreadCount|pendingCount)$/i.test(key)) {
        return [key, 0];
      }
      return [key, emptyCollections(nestedValue)];
    }),
  );

  return emptyValue as TData;
};

const successEnvelope = <TData,>(data: TData, message: string, requestId: string): TrainerCoachingCoachingProgressComparisonSuccessEnvelope<TData> => ({
  success: true,
  message,
  data,
  requestId,
});

const failureEnvelope = (
  message: string,
  errorCode: string,
  statusCode: number,
  requestId: string,
): TrainerCoachingCoachingProgressComparisonFailureEnvelope => ({
  success: false,
  message,
  data: null,
  error: message,
  errorCode,
  statusCode,
  requestId,
});

/**
 * Creates module-scoped handlers for the five canonical mock states.
 * Pass the existing feature-owned GET endpoint and its schema-shaped fixture data;
 * no endpoint, DTO field, or backend behavior is invented by this registry.
 * Apply one returned handler with `server.use(registry.EMPTY_DATA)`, etc.
 */
export function createTrainerCoachingCoachingProgressComparisonScenarioRegistry<TData>(endpoint: string, activeData: TData) {
  return {
    ACTIVE_RECORDS: http.get(endpoint, () =>
      HttpResponse.json(successEnvelope(activeData, 'Active fixture records loaded.', 'trainer_coaching_coaching_progress_comparison-active')),
    ),
    EMPTY_DATA: http.get(endpoint, () =>
      HttpResponse.json(successEnvelope(emptyCollections(activeData), 'No records found.', 'trainer_coaching_coaching_progress_comparison-empty')),
    ),
    SERVER_500_ERROR: http.get(endpoint, () =>
      HttpResponse.json(
        failureEnvelope('The mock server returned an internal error.', 'MOCK_SERVER_500', StatusCodes.INTERNAL_SERVER_ERROR, 'trainer_coaching_coaching_progress_comparison-server-500'),
        { status: StatusCodes.INTERNAL_SERVER_ERROR },
      ),
    ),
    NETWORK_TIMEOUT: http.get(endpoint, async () => {
      await delay(15000);
      return HttpResponse.json(
        failureEnvelope('The mock request timed out.', 'MOCK_NETWORK_TIMEOUT', StatusCodes.GATEWAY_TIMEOUT, 'trainer_coaching_coaching_progress_comparison-timeout'),
        { status: StatusCodes.GATEWAY_TIMEOUT },
      );
    }),
    UNAUTHORIZED_401: http.get(endpoint, () =>
      HttpResponse.json(
        failureEnvelope('The mock session has expired.', 'MOCK_UNAUTHORIZED', StatusCodes.UNAUTHORIZED, 'trainer_coaching_coaching_progress_comparison-unauthorized'),
        { status: StatusCodes.UNAUTHORIZED },
      ),
    ),
    FORBIDDEN_403: http.get(endpoint, () =>
      HttpResponse.json(
        failureEnvelope('The mock user does not have permission.', 'MOCK_FORBIDDEN', StatusCodes.FORBIDDEN, 'trainer_coaching_coaching_progress_comparison-forbidden'),
        { status: StatusCodes.FORBIDDEN },
      ),
    ),
  } as const;
}
