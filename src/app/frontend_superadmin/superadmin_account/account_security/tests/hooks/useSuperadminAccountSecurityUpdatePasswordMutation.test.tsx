import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminProfileApi } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.api';
import { useSuperadminAccountSecurityUpdatePasswordMutation } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityUpdatePasswordMutation';
import type { UpdateSuperadminPasswordPayload } from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security.types';

import type { ReactNode } from 'react';

vi.mock(
  '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.api',
  () => ({ superadminProfileApi: { updatePassword: vi.fn() } }),
);
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { wrapper, invalidateSpy };
}

describe('useSuperadminAccountSecurityUpdatePasswordMutation', () => {
  const payload: UpdateSuperadminPasswordPayload = {
    currentPassword: 'OldPassword123!',
    newPassword: 'NewPassword123!',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('passes payload and idempotency key, invalidates queries, and shows success toast', async () => {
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
    expect(invalidateSpy).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith('Password updated', {
      id: 'superadmin-security-password-success',
    });
  });

  it('throws SuperadminAccountSecurityFormApiError with validationErrors and surfaces backend error toast', async () => {
    vi.mocked(superadminProfileApi.updatePassword).mockResolvedValue({
      success: false,
      data: null,
      statusCode: 400,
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
});
