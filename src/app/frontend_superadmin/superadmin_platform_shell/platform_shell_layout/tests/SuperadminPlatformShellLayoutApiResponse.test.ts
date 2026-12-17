import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { SuperadminPlatformShellLayoutApiResponseSchema } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/schemas/superadmin_platform_shell_layout_api_response.schemas';

const schema = SuperadminPlatformShellLayoutApiResponseSchema(z.object({ count: z.number() }));
const requestId = '12345678-1234-4234-8234-123456789abc';
describe('shell canonical transport contract', () => {
  it('accepts a typed success and canonical null-data failure', () => {
    expect(schema.safeParse({ success: true, message: 'OK', data: { count: 0 }, requestId }).success).toBe(true);
    expect(schema.safeParse({ success: false, message: 'Unavailable', data: null, requestId, errorCode: 'UNAVAILABLE', statusCode: 503 }).success).toBe(true);
  });
  it('rejects missing request identity, mismatched data and non-null failure payloads', () => {
    expect(schema.safeParse({ success: true, message: 'OK', data: { count: 0 } }).success).toBe(false);
    expect(schema.safeParse({ success: true, message: 'OK', data: { count: '0' }, requestId }).success).toBe(false);
    expect(schema.safeParse({ success: false, message: 'Unavailable', data: { count: 1 }, requestId, errorCode: 'UNAVAILABLE', statusCode: 503 }).success).toBe(false);
  });
});
