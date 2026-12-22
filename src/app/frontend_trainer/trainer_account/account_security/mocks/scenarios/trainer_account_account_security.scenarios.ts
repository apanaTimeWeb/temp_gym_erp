import { StatusCodes } from 'http-status-codes';
import { delay, http, HttpResponse } from 'msw';

/** Canonical deterministic MSW scenarios for account_security. */
import type {
  TrainerAccountAccountSecurityFailureEnvelope,
  TrainerAccountAccountSecuritySuccessEnvelope,
} from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountAccountSecurityMockScenarioTypes';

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

const successEnvelope = <TData,>(
  data: TData,
  message: string,
  requestId: string,
): TrainerAccountAccountSecuritySuccessEnvelope<TData> => ({
  success: true,
  message,
  data,
  requestId,
});

const failureEnvelope = (
  message: string,
  error: string,
  errorCode: string,
  statusCode: number,
  requestId: string,
): TrainerAccountAccountSecurityFailureEnvelope & { error: string } => ({
  success: false,
  message,
  data: null,
  error,
  errorCode,
  statusCode,
  requestId,
});

/**
 * Creates module-scoped handlers for the canonical mock states.
 * Pass the existing feature-owned GET endpoint and its schema-shaped fixture data.
 */
export function createTrainerAccountAccountSecurityScenarioRegistry<TData>(endpoint: string, activeData: TData) {
  return {
    ACTIVE_RECORDS: http.get(endpoint, () =>
      HttpResponse.json(successEnvelope(activeData, 'Active fixture records loaded.', crypto.randomUUID())),
    ),
    EMPTY_DATA: http.get(endpoint, () =>
      HttpResponse.json(successEnvelope(emptyCollections(activeData), 'No records found.', crypto.randomUUID())),
    ),
    SERVER_500_ERROR: http.get(endpoint, () =>
      HttpResponse.json(
        failureEnvelope(
          'The mock server returned an internal error.',
          'INTERNAL_SERVER_ERROR',
          'MOCK_SERVER_500',
          StatusCodes.INTERNAL_SERVER_ERROR,
          crypto.randomUUID(),
        ),
        { status: StatusCodes.INTERNAL_SERVER_ERROR },
      ),
    ),
    NETWORK_TIMEOUT: http.get(endpoint, async () => {
      await delay(15000);
      return HttpResponse.json(
        failureEnvelope(
          'The mock request timed out.',
          'GATEWAY_TIMEOUT',
          'MOCK_NETWORK_TIMEOUT',
          StatusCodes.GATEWAY_TIMEOUT,
          crypto.randomUUID(),
        ),
        { status: StatusCodes.GATEWAY_TIMEOUT },
      );
    }),
    UNAUTHORIZED_401: http.get(endpoint, () =>
      HttpResponse.json(
        failureEnvelope(
          'The mock session has expired.',
          'UNAUTHORIZED',
          'MOCK_UNAUTHORIZED',
          StatusCodes.UNAUTHORIZED,
          crypto.randomUUID(),
        ),
        { status: StatusCodes.UNAUTHORIZED },
      ),
    ),
    FORBIDDEN_403: http.get(endpoint, () =>
      HttpResponse.json(
        failureEnvelope(
          'The mock user does not have permission.',
          'FORBIDDEN',
          'MOCK_FORBIDDEN',
          StatusCodes.FORBIDDEN,
          crypto.randomUUID(),
        ),
        { status: StatusCodes.FORBIDDEN },
      ),
    ),
  } as const;
}
