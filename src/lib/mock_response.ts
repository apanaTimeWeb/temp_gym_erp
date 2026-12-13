import type { ApiResponse, ApiSuccess } from '@/lib/api';

type Pagination = NonNullable<ApiSuccess<unknown>['meta']>;
type MockPaginationInput = Omit<Pagination, 'hasNextPage' | 'hasPrevPage'> & Partial<Pick<Pagination, 'hasNextPage' | 'hasPrevPage'>>;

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
    requestId: crypto.randomUUID(),
    ...(meta === undefined ? {} : { meta }),
  };
  return { ...payload, status: 200, ok: true, json: async () => payload, text: async () => JSON.stringify(payload) };
}
