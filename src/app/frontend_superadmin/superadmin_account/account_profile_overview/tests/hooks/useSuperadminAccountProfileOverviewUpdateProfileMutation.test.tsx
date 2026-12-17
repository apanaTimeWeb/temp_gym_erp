import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminProfileApi } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.api';
import { SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.query_keys';
import { useSuperadminAccountProfileOverviewUpdateProfileMutation } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewUpdateProfileMutation';

import type { ReactNode } from 'react';

vi.mock('@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.api', () => ({
  superadminProfileApi: { updateProfile: vi.fn() },
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe('useSuperadminAccountProfileOverviewUpdateProfileMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reconciles query cache and shows backend message on success', async () => {
    const successResponse = {
      success: true as const,
      message: 'Updated from backend',
      data: {
        id: 'sa_1',
        name: 'Satya',
        email: 'satya@apnatime.com',
        role: 'SUPERADMIN' as const,
        lastLoginAt: '2026-01-01T00:00:00.000Z',
        createdAt: '2025-01-01T00:00:00.000Z',
        twoFactorEnabled: false,
      },
      requestId: 'test-request-id',
    };
    vi.mocked(superadminProfileApi.updateProfile).mockResolvedValue(successResponse);

    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSuperadminAccountProfileOverviewUpdateProfileMutation(), { wrapper });
    const input = { payload: { name: 'Satya', phone: '+91 9876543210' }, idempotencyKey: 'key-1' };

    await result.current.mutateAsync(input);

    expect(superadminProfileApi.updateProfile).toHaveBeenCalledWith(input.payload, 'key-1');
    expect(client.getQueryData(SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS.all)).toEqual(successResponse);
    expect(toast.success).toHaveBeenCalledWith('Updated from backend', { id: 'superadmin-profile-update-success' });
  });

  it('preserves structured validationErrors and surfaces backend error message on 400 failure', async () => {
    vi.mocked(superadminProfileApi.updateProfile).mockResolvedValue({
      success: false,
      message: 'Phone format rejected by server',
      data: null,
      errorCode: 'VALIDATION_ERROR',
      statusCode: 400,
      requestId: 'req-400',
      validationErrors: [{ field: 'phone', message: 'Invalid phone' }],
    });

    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSuperadminAccountProfileOverviewUpdateProfileMutation(), { wrapper });

    await expect(
      result.current.mutateAsync({ payload: { name: 'Satya', phone: '123' }, idempotencyKey: 'key-2' }),
    ).rejects.toMatchObject({
      name: 'SuperadminAccountProfileOverviewFormApiError',
      message: 'Phone format rejected by server',
      validationErrors: [{ field: 'phone', message: 'Invalid phone' }],
    });

    expect(toast.error).toHaveBeenCalledWith('Phone format rejected by server', { id: 'superadmin-profile-update-error' });
  });
});
