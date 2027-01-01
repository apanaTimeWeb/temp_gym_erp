import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchGymDetailBusinessOverview } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/api/superadmin_gyms_detail_business_overview.api';
import { SUPERADMIN_GYMS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/api/superadmin_gyms_detail.query_keys';
import { useSuperadminGymsDetail } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/hooks/useSuperadminGymsDetail';
import { SUPERADMIN_GYM_DETAIL_BUSINESS_OVERVIEW_MOCK_FIXTURES } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/mocks/SuperadminGymsDetailMockFixtures';
import { resetSuperadminGymsMockState } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/mocks/SuperadminGymsDetailMockHandlers';

import type { ReactNode } from 'react';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock('@/app/frontend_superadmin/superadmin_gyms/gyms_detail/api/superadmin_gyms_detail_business_overview.api', () => ({
  fetchGymDetailBusinessOverview: vi.fn(),
}));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'sa_1', tenantId: 'tenant_1' } }),
}));

const mockedFetch = vi.mocked(fetchGymDetailBusinessOverview);

beforeEach(() => {
  resetSuperadminGymsMockState();
});

describe('useSuperadminGymsDetail', () => {
  const scopedKey = SUPERADMIN_GYMS_QUERY_KEYS.scopedDetailBusinessOverview(
    { tenantId: 'tenant_1', userId: 'sa_1' },
    't2',
  );
  let queryClient: QueryClient;

  function TestQueryProvider({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    mockedFetch.mockReset();
  });

  it('passes the route gym ID to the API and namespaces its scoped query cache', async () => {
    const payload = {
      success: true as const,
      message: 'Gym loaded.',
      data: SUPERADMIN_GYM_DETAIL_BUSINESS_OVERVIEW_MOCK_FIXTURES.t2!,
      requestId: crypto.randomUUID(),
    };
    mockedFetch.mockResolvedValue(payload);
    const { result } = renderHook(() => useSuperadminGymsDetail('t2'), {
      wrapper: TestQueryProvider,
    });
    await waitFor(() => expect(result.current.data?.data?.gymId).toBe('t2'));
    expect(mockedFetch).toHaveBeenCalledWith('t2');
    expect(queryClient.getQueryData(scopedKey)).toEqual(payload);
  });

  it('treats a resolved API failure envelope as a query error and masks 500 details', async () => {
    mockedFetch.mockResolvedValue({
      success: false,
      message: 'SQLSTATE[42P01] internal table missing',
      data: null,
      errorCode: 'TEST_FAILURE',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: crypto.randomUUID(),
    });
    const { result } = renderHook(() => useSuperadminGymsDetail('t2'), { wrapper: TestQueryProvider });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('ui.failed_to_load_gym_details_2969c6c4');
    expect(result.current.data).toBeUndefined();
    expect(queryClient.getQueryData(scopedKey)).toBeUndefined();
  });
});
