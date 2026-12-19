import { StatusCodes } from 'http-status-codes';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { SuperadminPlatformShellLayoutApiResponseSchema } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/schemas/superadmin_platform_shell_layout_api_response.schemas';

const schema = SuperadminPlatformShellLayoutApiResponseSchema(z.object({ count: z.number() }));
const requestId = '12345678-1234-4234-8234-123456789abc';

describe('shell canonical transport contract', () => {
  it('accepts typed success with pagination metadata and canonical null-data failure', () => {
    expect(schema.safeParse({
      success: true,
      message: 'OK',
      data: { count: 0 },
      meta: { total: 10, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId,
    }).success).toBe(true);
    expect(schema.safeParse({
      success: false,
      message: 'Unavailable',
      data: null,
      requestId,
      errorCode: 'UNAVAILABLE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      validationErrors: [{ field: 'email', message: 'Invalid' }],
    }).success).toBe(true);
  });

  it('rejects missing request identity, mismatched data, out-of-range status, and non-null failure payloads', () => {
    expect(schema.safeParse({ success: true, message: 'OK', data: { count: 0 } }).success).toBe(false);
    expect(schema.safeParse({ success: true, message: 'OK', data: { count: '0' }, requestId }).success).toBe(false);
    expect(schema.safeParse({ success: false, message: 'Unavailable', data: { count: 1 }, requestId, errorCode: 'UNAVAILABLE', statusCode: StatusCodes.SERVICE_UNAVAILABLE }).success).toBe(false);
    expect(schema.safeParse({ success: false, message: 'Bad', data: null, requestId, errorCode: 'BAD', statusCode: StatusCodes.OK }).success).toBe(false);
  });
});
