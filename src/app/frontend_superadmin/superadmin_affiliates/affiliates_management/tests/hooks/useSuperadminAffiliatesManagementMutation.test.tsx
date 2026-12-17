import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SUPERADMIN_AFFILIATES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/api/superadmin_affiliates_management.query_keys';
import { useSuperadminAffiliatesManagementMutation } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementMutation';

import type { ReactNode } from 'react';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en-IN' }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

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

  it('executes a successful mutation, calls onSuccess, invalidates query cache, and toasts response message', async () => {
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
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: SUPERADMIN_AFFILIATES_QUERY_KEYS.all });
    expect(toast.success).toHaveBeenCalledWith('Created', { id: 'affiliate-test' });
  });

  it('surfaces backend domain res.message for ApiFailure and localized fallback for unexpected exceptions', async () => {
    const { wrapper } = createWrapper();
    const onError = vi.fn();
    const { result } = renderHook(() => useSuperadminAffiliatesManagementMutation(), { wrapper });

    await act(async () => {
      await result.current.mutate(
        async () => ({
          success: false,
          data: null,
          statusCode: 409,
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
      await result.current.mutate(async () => {
        throw new Error('Low-level socket hangup');
      }, { toastId: 'affiliate-net-err' });
    });

    expect(toast.error).toHaveBeenCalledWith('errors.unexpected', { id: 'affiliate-net-err' });
  });
});
