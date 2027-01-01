import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { toast } from '@/lib/toast';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SUPERADMIN_AFFILIATES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/api/superadmin_affiliates_management.query_keys';
import { useSuperadminAffiliatesManagementMutation } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementMutation';

import type { ReactNode } from 'react';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en-IN' }));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'u-1', name: 'SA', email: 'sa@example.test', role: 'SUPERADMIN', tenantId: 't-1' },
  }),
}));

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidateQueries = vi.spyOn(client, 'invalidateQueries').mockResolvedValue();
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  return { wrapper, invalidateQueries };
}

describe('useSuperadminAffiliatesManagementMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('executes a successful mutation, calls onSuccess, invalidates scoped query cache, and toasts response message', async () => {
    const { wrapper, invalidateQueries } = createWrapper();
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useSuperadminAffiliatesManagementMutation(), { wrapper });

    await act(async () => {
      await result.current.mutate(
        async () => ({ success: true, message: 'Created', data: { id: 'a-1' }, requestId: 'req-1' }),
        { toastId: 'affiliate-test', onSuccess },
      );
    });

    expect(onSuccess).toHaveBeenCalledWith({ id: 'a-1' });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: SUPERADMIN_AFFILIATES_QUERY_KEYS.scoped({ tenantId: 't-1', userId: 'u-1' }),
    });
    expect(toast.success).toHaveBeenCalledWith('Created', { id: 'affiliate-test' });
  });

  it('falls back to localized success copy when response.message is empty', async () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useSuperadminAffiliatesManagementMutation(), { wrapper });

    await act(async () => {
      await result.current.mutate(
        async () => ({ success: true, message: '   ', data: { id: 'a-2' }, requestId: 'req-empty' }),
        { toastId: 'affiliate-empty-msg' },
      );
    });

    expect(toast.success).toHaveBeenCalledWith('state.success', { id: 'affiliate-empty-msg' });
  });

  it('surfaces backend domain res.message for 4xx ApiFailure, masks 5xx errors, and uses localized fallback for unexpected exceptions', async () => {
    const { wrapper } = createWrapper();
    const onError = vi.fn();
    const { result } = renderHook(() => useSuperadminAffiliatesManagementMutation(), { wrapper });

    await act(async () => {
      await result.current.mutate(
        async () => ({
          success: false,
          data: null,
          statusCode: StatusCodes.CONFLICT,
          errorCode: 'DUPLICATE_REFERRAL_CODE',
          message: 'Referral code already in use',
          requestId: 'req-2',
        }),
        { toastId: 'affiliate-domain-err', onError },
      );
    });

    expect(toast.error).toHaveBeenCalledWith('Referral code already in use', { id: 'affiliate-domain-err' });
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'Referral code already in use' }));

    await act(async () => {
      await result.current.mutate(
        async () => ({
          success: false,
          data: null,
          statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
          errorCode: 'INTERNAL_SERVER_ERROR',
          message: 'Postgres connection failed',
          requestId: 'req-500',
        }),
        { toastId: 'affiliate-500-err' },
      );
    });

    expect(toast.error).toHaveBeenCalledWith('ui.action_failed_retry', { id: 'affiliate-500-err' });

    await act(async () => {
      await result.current.mutate(async () => {
        throw new Error('Low-level socket hangup');
      }, { toastId: 'affiliate-net-err' });
    });

    expect(toast.error).toHaveBeenCalledWith('errors.unexpected', { id: 'affiliate-net-err' });
  });
});
