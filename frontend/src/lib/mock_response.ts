// Relative host import avoids isolated feature ambient module declarations.
import type { ApiResponse, ApiSuccess, ApiFailure } from './api';

type Pagination = NonNullable<ApiSuccess<unknown>['meta']>;
type MockPaginationInput = Omit<Pagination, 'hasNextPage' | 'hasPrevPage'> & Partial<Pick<Pagination, 'hasNextPage' | 'hasPrevPage'>>;

function mockRequestId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

/** Development fixture envelope infrastructure only. No feature data or production fallback. */
export function buildMockSuccess<T>(data: T, message = 'Success', pagination?: MockPaginationInput): ApiResponse<T> {
  const meta: Pagination | undefined = pagination === undefined ? undefined : {
    ...pagination,
    hasNextPage: pagination.hasNextPage ?? pagination.page < pagination.totalPages,
    hasPrevPage: pagination.hasPrevPage ?? pagination.page > 1,
  };
  const payload: ApiSuccess<T> = {
    success: true,
    message,
    data,
    requestId: mockRequestId(),
    ...(meta === undefined ? {} : { meta }),
  };
  return { ...payload, status: 200, ok: true, json: async () => payload, text: async () => JSON.stringify(payload) };
}

/** Failure envelope for development fixtures; never return an unrelated record as success. */
export function buildMockFailure(message: string, statusCode: 400 | 404 | 409): ApiResponse<never> {
  const payload: ApiFailure = {
    success: false, message, data: null, requestId: mockRequestId(), statusCode,
    errorCode: statusCode === 404 ? 'NOT_FOUND' : statusCode === 409 ? 'CONFLICT' : 'INVALID_REQUEST',
  };
  return { ...payload, status: statusCode, ok: false, json: async () => payload, text: async () => JSON.stringify(payload) };
}
