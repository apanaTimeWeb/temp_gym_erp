import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { toast } from '@/lib/toast';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminProfileApi } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.api';
import { SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.query_keys';
import { useSuperadminAccountSecurityUpdatePasswordMutation } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityUpdatePasswordMutation';
import type { UpdateSuperadminPasswordPayload } from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security.types';

import type { ReactNode } from 'react';

vi.mock(
  '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.api',
  () => ({ superadminProfileApi: { updatePassword: vi.fn() } }),
);
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'sa_1', tenantId: 'tenant_1' } }),
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { wrapper, invalidateSpy };
}

describe('useSuperadminAccountSecurityUpdatePasswordMutation', () => {
  const scopedKey = SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS.scoped({ tenantId: 'tenant_1', userId: 'sa_1' });
  const payload: UpdateSuperadminPasswordPayload = {
    currentPassword: 'OldPassword123!',
    newPassword: 'NewPassword123!',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('passes payload and idempotency key, invalidates scoped queries, and shows success toast', async () => {
    vi.mocked(superadminProfileApi.updatePassword).mockResolvedValue({
      success: true,
      message: 'Password updated',
      data: null,
      requestId: 'req-1',
    });
    const { wrapper, invalidateSpy } = createWrapper();
    const { result } = renderHook(() => useSuperadminAccountSecurityUpdatePasswordMutation(), { wrapper });

    await result.current.mutateAsync({ payload, idempotencyKey: 'idem-key-1' });

    expect(superadminProfileApi.updatePassword).toHaveBeenCalledWith(payload, 'idem-key-1');
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: scopedKey });
    expect(toast.success).toHaveBeenCalledWith('Password updated', {
      id: 'superadmin-security-password-success',
    });
  });

  it('throws SuperadminAccountSecurityFormApiError with validationErrors and surfaces backend error toast', async () => {
    vi.mocked(superadminProfileApi.updatePassword).mockResolvedValue({
      success: false,
      data: null,
      statusCode: StatusCodes.BAD_REQUEST,
      errorCode: 'INVALID_CURRENT_PASSWORD',
      message: 'Current password is incorrect',
      validationErrors: [{ field: 'currentPassword', message: 'Current password does not match' }],
      requestId: 'req-2',
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSuperadminAccountSecurityUpdatePasswordMutation(), { wrapper });

    await expect(result.current.mutateAsync({ payload, idempotencyKey: 'idem-key-2' })).rejects.toMatchObject({
      name: 'SuperadminAccountSecurityFormApiError',
      message: 'Current password is incorrect',
      validationErrors: [{ field: 'currentPassword', message: 'Current password does not match' }],
    });

    expect(toast.error).toHaveBeenCalledWith('Current password is incorrect', {
      id: 'superadmin-security-password-error',
    });
  });

  it('masks raw 500 server messages with a localized fallback toast', async () => {
    vi.mocked(superadminProfileApi.updatePassword).mockResolvedValue({
      success: false,
      data: null,
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'SQLSTATE[08006] connection refused at auth.ts (44:2)',
      requestId: 'req-500',
    });
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSuperadminAccountSecurityUpdatePasswordMutation(), { wrapper });

    await expect(result.current.mutateAsync({ payload, idempotencyKey: 'idem-key-3' })).rejects.toMatchObject({
      name: 'SuperadminAccountSecurityFormApiError',
      message: 'ui.password_update_failed',
    });

    expect(toast.error).toHaveBeenCalledWith('ui.password_update_failed', {
      id: 'superadmin-security-password-error',
    });
  });
});
