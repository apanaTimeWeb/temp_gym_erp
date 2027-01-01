import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { toast } from '@/lib/toast';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminProfileApi } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.api';
import { SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.query_keys';
import { useSuperadminAccountSecurityToggleTwoFactorMutation } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityToggleTwoFactorMutation';
import type {
  SuperadminAccountProfileData,
  Toggle2FAPayload,
} from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security.types';

import type { ReactNode } from 'react';

vi.mock(
  '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.api',
  () => ({ superadminProfileApi: { updateTwoFactor: vi.fn() } }),
);
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'sa_1', tenantId: 'tenant_1' } }),
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const setQueryDataSpy = vi.spyOn(client, 'setQueryData');
  const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { wrapper, setQueryDataSpy, invalidateSpy };
}

describe('useSuperadminAccountSecurityToggleTwoFactorMutation', () => {
  const scopedKey = SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS.scoped({ tenantId: 'tenant_1', userId: 'sa_1' });
  const payload: Toggle2FAPayload = { enabled: true, password: 'CurrentPassword123!' };
  const authoritativeProfile: SuperadminAccountProfileData = {
    id: 'sa-1',
    name: 'Aarav Sharma',
    email: 'aarav@gym.test',
    phone: '+919999999999',
    role: 'SUPERADMIN',
    twoFactorEnabled: true,
    lastLoginAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2025-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reconciles authoritative res.data into scoped query cache, invalidates queries, and shows success toast', async () => {
    vi.mocked(superadminProfileApi.updateTwoFactor).mockResolvedValue({
      success: true,
      message: 'Two-factor authentication enabled',
      data: authoritativeProfile,
      requestId: 'req-1',
    });
    const { wrapper, setQueryDataSpy, invalidateSpy } = createWrapper();
    const { result } = renderHook(() => useSuperadminAccountSecurityToggleTwoFactorMutation(), { wrapper });

    await result.current.mutateAsync({ payload, idempotencyKey: 'idem-2fa-1' });

    expect(superadminProfileApi.updateTwoFactor).toHaveBeenCalledWith(payload, 'idem-2fa-1');
    expect(setQueryDataSpy).toHaveBeenCalledWith(scopedKey, authoritativeProfile);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: scopedKey });
    expect(toast.success).toHaveBeenCalledWith('Two-factor authentication enabled', {
      id: 'superadmin-security-2fa-success',
    });
  });

  it('throws SuperadminAccountSecurityFormApiError and shows backend error toast on failure', async () => {
    vi.mocked(superadminProfileApi.updateTwoFactor).mockResolvedValue({
      success: false,
      data: null,
      statusCode: StatusCodes.FORBIDDEN,
      errorCode: 'INVALID_PASSWORD',
      message: 'Password verification failed',
      requestId: 'req-2',
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSuperadminAccountSecurityToggleTwoFactorMutation(), { wrapper });

    await expect(result.current.mutateAsync({ payload, idempotencyKey: 'idem-2fa-2' })).rejects.toMatchObject({
      name: 'SuperadminAccountSecurityFormApiError',
      message: 'Password verification failed',
    });

    expect(toast.error).toHaveBeenCalledWith('Password verification failed', {
      id: 'superadmin-security-2fa-error',
    });
  });

  it('masks raw 500 server messages with a localized fallback toast', async () => {
    vi.mocked(superadminProfileApi.updateTwoFactor).mockResolvedValue({
      success: false,
      data: null,
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'TypeError: Cannot read properties of null',
      requestId: 'req-500',
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSuperadminAccountSecurityToggleTwoFactorMutation(), { wrapper });

    await expect(result.current.mutateAsync({ payload, idempotencyKey: 'idem-2fa-3' })).rejects.toMatchObject({
      name: 'SuperadminAccountSecurityFormApiError',
      message: 'ui.two_factor_update_failed',
    });

    expect(toast.error).toHaveBeenCalledWith('ui.two_factor_update_failed', {
      id: 'superadmin-security-2fa-error',
    });
  });
});
