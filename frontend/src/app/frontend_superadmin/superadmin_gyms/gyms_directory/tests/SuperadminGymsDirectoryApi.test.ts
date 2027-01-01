import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api';
import { gymsApi } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/api/superadmin_gyms_directory.api';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));

describe('gymsApi.exitGhostLogin', () => {
  beforeEach(() => vi.clearAllMocks());

  it('posts exit-ghost-login with an idempotency key and zero client-supplied identity claims', async () => {
    const okResponse: Awaited<ReturnType<typeof apiFetch>> = { success: true, message: 'ok', data: null, requestId: 'test-request-id' };
    vi.mocked(apiFetch).mockResolvedValue(okResponse);

    await gymsApi.exitGhostLogin('exit-intent-key');

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/auth/exit-ghost-login',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Idempotency-Key': 'exit-intent-key' },
      }),
    );
  });
});
