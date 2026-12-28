import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminProfileApi } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.api';
import { useSuperadminAccountProfileOverviewPage } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewPage';
import { resetSuperadminAccountProfileMockState } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/mocks/handlers/SuperadminAccountProfileOverviewMockHandlers';

import type { ReactNode } from 'react';

vi.mock('@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.api', () => ({
  superadminProfileApi: {
    fetchProfile: vi.fn().mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        id: 'sa_1',
        name: 'Admin',
        email: 'admin@test.com',
        role: 'SUPERADMIN',
        twoFactorEnabled: false,
        lastLoginAt: '2026-01-01T00:00:00.000Z',
        createdAt: '2025-01-01T00:00:00.000Z',
      },
      requestId: 'req-1',
    }),
    updateProfile: vi.fn(),
  },
}));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'sa_1', tenantId: 'tenant_1' } }),
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe('useSuperadminAccountProfileOverviewPage hook', () => {
  beforeEach(() => {
    resetSuperadminAccountProfileMockState();
    vi.mocked(superadminProfileApi.updateProfile).mockReset();
  });

  it('owns only personal profile and export operations and reuses the same idempotency key on retry', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    vi.mocked(superadminProfileApi.updateProfile)
      .mockResolvedValueOnce({
        success: false,
        message: 'Validation failed',
        data: null,
        errorCode: 'VALIDATION_ERROR',
        statusCode: StatusCodes.BAD_REQUEST,
        requestId: 'req-err',
        validationErrors: [{ field: 'name', message: 'Too short' }],
      })
      .mockResolvedValueOnce({
        success: true,
        message: 'Profile updated',
        data: {
          id: 'sa_1',
          name: 'Admin Updated',
          email: 'admin@test.com',
          role: 'SUPERADMIN',
          twoFactorEnabled: false,
          lastLoginAt: '2026-01-01T00:00:00.000Z',
          createdAt: '2025-01-01T00:00:00.000Z',
        },
        requestId: 'req-ok',
      });

    const { result } = renderHook(() => useSuperadminAccountProfileOverviewPage(), { wrapper });
    expect(result.current.isSavingPersonal).toBe(false);
    expect(result.current).not.toHaveProperty('updatePassword');
    expect(result.current).not.toHaveProperty('toggleTwoFactor');

    const payload = { name: 'Admin Updated', phone: '+91 9876543210', timezone: 'Asia/Kolkata', language: 'en' };
    await expect(result.current.updatePersonalProfile(payload)).rejects.toMatchObject({
      name: 'SuperadminAccountProfileOverviewFormApiError',
      validationErrors: [{ field: 'name', message: 'Too short' }],
    });

    await act(async () => {
      await result.current.updatePersonalProfile(payload);
    });

    const firstKey = vi.mocked(superadminProfileApi.updateProfile).mock.calls[0]?.[1];
    const secondKey = vi.mocked(superadminProfileApi.updateProfile).mock.calls[1]?.[1];
    expect(firstKey).toBeTruthy();
    expect(secondKey).toBe(firstKey);
  });
});
