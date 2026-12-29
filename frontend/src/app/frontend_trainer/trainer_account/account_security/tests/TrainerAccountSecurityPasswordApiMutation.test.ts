import { describe, expect, it, vi, beforeEach } from 'vitest';
const api = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock('@/lib/api', () => ({ apiFetch: api.fetch }));
import { TrainerAccountSecurityApi } from '@/app/frontend_trainer/trainer_account/account_security/api/TrainerAccountSecurityProfileApi';
import { TRAINER_ACCOUNT_SECURITY_API } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';

const requestId = 'password-mutation-1';
describe('Security password API mutation', () => {
  beforeEach(() => api.fetch.mockReset());
  it('fetches security posture from the 1:1 owned /api/v1/trainer/trainer_profile/security route', async () => {
    api.fetch.mockResolvedValue({
      success: true,
      requestId,
      message: 'Security posture loaded.',
      data: {
        id: '22222222-2222-4222-8222-222222222222',
        email: 'trainer@example.com',
        mfaEnabled: true,
        accountActive: true,
        activeSessionCount: 1,
        passwordLastUpdatedAt: '2026-12-28T10:00:00.000Z',
      },
    });
    const result = await TrainerAccountSecurityApi.fetchSecurityPosture();
    expect(api.fetch).toHaveBeenCalledWith(TRAINER_ACCOUNT_SECURITY_API.SECURITY);
    expect(TRAINER_ACCOUNT_SECURITY_API.SECURITY).toBe('/api/v1/trainer/trainer_profile/security');
    expect(result.data?.mfaEnabled).toBe(true);
  });
  it('sends an idempotent password mutation to the frozen /api/v1 URL contract', async () => {
    api.fetch.mockResolvedValue({ success: true, requestId, message: 'Password updated.', data: null });
    const result = await TrainerAccountSecurityApi.updatePassword({ currentPassword: 'old-password', newPassword: 'new-password' }, 'safe-uuid-v4-key');
    expect(result.success).toBe(true);
    expect(api.fetch).toHaveBeenCalledWith(
      '/api/v1/trainer/trainer_profile/password',
      expect.objectContaining({ method: 'PATCH', headers: { 'Idempotency-Key': 'safe-uuid-v4-key' } }),
    );
  });
  it('rejects missing canonical response request identity', async () => {
    api.fetch.mockResolvedValue({ success: true, message: 'Password updated.', data: null });
    await expect(TrainerAccountSecurityApi.updatePassword({ currentPassword: 'old-password', newPassword: 'new-password' }, 'safe-key')).rejects.toThrow();
  });
});
