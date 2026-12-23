import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { gymsApi } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/api/superadmin_gyms_detail.api';
import { useSuperadminGymsDetailExitGhostLogin } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/hooks/useSuperadminGymsDetailExitGhostLogin';

import type { ApiFailure } from '@/lib/api';
import type { Mock } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock('@/app/frontend_superadmin/superadmin_gyms/gyms_detail/api/superadmin_gyms_detail.api', () => ({ gymsApi: { exitGhostLogin: vi.fn() } }));
vi.mock('@/app/frontend_superadmin/superadmin_gyms/gyms_detail/state/useSuperadminGymsDetailGymGhostLoginStore', () => ({
  useSuperadminGymsDetailGymGhostLoginStore: (selector: (state: { clearGhostLogin: () => void }) => unknown) => selector({ clearGhostLogin: vi.fn() }),
}));

describe('useSuperadminGymsDetailExitGhostLogin', () => {
  it('reuses the same idempotency key after a failed exit intent and masks 500 error messages', async () => {
    const failedExit: ApiFailure = {
      success: false,
      message: 'Internal SQL exit failure',
      data: null,
      errorCode: 'TEST_FAILURE',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: '00000000-0000-4000-8000-000000000099',
    };
    vi.mocked(gymsApi.exitGhostLogin).mockResolvedValue(failedExit);
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => createElement(QueryClientProvider, { client: queryClient }, children);
    const { result } = renderHook(() => useSuperadminGymsDetailExitGhostLogin(), { wrapper });
    await act(async () => { await expect(result.current.exitGhostLogin()).rejects.toThrow('ui.action_failed_retry'); });
    await act(async () => { await expect(result.current.exitGhostLogin()).rejects.toThrow('ui.action_failed_retry'); });
    expect(gymsApi.exitGhostLogin).toHaveBeenCalledTimes(2);
    const exitGhostLoginMock = gymsApi.exitGhostLogin as unknown as Mock;
    expect(exitGhostLoginMock.mock.calls[0]?.[0]).toBe(exitGhostLoginMock.mock.calls[1]?.[0]);
  });
});
