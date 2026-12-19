import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usageMetersApi } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/api/superadmin_billing_usage_meters_dashboard.api';
import { SUPERADMIN_BILLING_USAGE_METERS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/api/superadmin_billing_usage_meters_dashboard.query_keys';
import { useSuperadminBillingUsageMetersDashboardPage } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/hooks/useSuperadminBillingUsageMetersDashboardPage';
import { MOCK_SUPERADMIN_BILLING_USAGE_METERS } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/mocks/fixtures/SuperadminBillingUsageMetersDashboardMockFixtures';

import type { ApiFailure, ApiSuccess } from '@/lib/api';
import type { UsageMeter } from '@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/types/superadmin_billing_usage_meters_dashboard.types';
import type { ReactNode } from 'react';

const TEST_REQUEST_ID = '00000000-0000-4000-8000-000000000001';

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard/api/superadmin_billing_usage_meters_dashboard.api', () => ({ usageMetersApi: { fetchUsageMeters: vi.fn() } }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
  }),
}));

const params = { range: 'this_month' };
function wrapperFactory(client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  return function QueryClientTestWrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('useSuperadminBillingUsageMetersDashboardPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('calls the owning API facade with normalized parameters and uses scoped query keys', async () => {
    const okResponse: ApiSuccess<UsageMeter[]> = {
      success: true,
      message: 'ok',
      data: MOCK_SUPERADMIN_BILLING_USAGE_METERS,
      requestId: TEST_REQUEST_ID,
    };
    vi.mocked(usageMetersApi.fetchUsageMeters).mockResolvedValue(okResponse);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useSuperadminBillingUsageMetersDashboardPage(params), { wrapper: wrapperFactory(client) });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(usageMetersApi.fetchUsageMeters).toHaveBeenCalledWith(params);
    expect(result.current.data?.data).toEqual(MOCK_SUPERADMIN_BILLING_USAGE_METERS);
    const cachedKeys = client.getQueryCache().getAll().map((q) => q.queryKey);
    expect(cachedKeys).toEqual([
      SUPERADMIN_BILLING_USAGE_METERS_QUERY_KEYS.scopedList({ tenantId: 'tenant-1', userId: 'sa-1' }, params),
    ]);
  });

  it('surfaces a rejected request as query error and does not fabricate empty success data', async () => {
    vi.mocked(usageMetersApi.fetchUsageMeters).mockRejectedValue(new Error('network failure'));
    const { result } = renderHook(() => useSuperadminBillingUsageMetersDashboardPage(params), { wrapper: wrapperFactory() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });

  it('treats a resolved ApiFailure envelope as a query error and masks 5xx internals', async () => {
    const serverFailure: ApiFailure = {
      success: false,
      message: 'Prisma SQL failure at meters.ts:18',
      data: null,
      errorCode: 'INTERNAL_SERVER_ERROR',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: TEST_REQUEST_ID,
    };
    vi.mocked(usageMetersApi.fetchUsageMeters).mockResolvedValue(serverFailure);
    const { result } = renderHook(() => useSuperadminBillingUsageMetersDashboardPage(params), { wrapper: wrapperFactory() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
    expect(result.current.error?.message).toBe('Failed to load usage meters');
  });

  it('does not request data when the date interval is invalid', () => {
    const { result } = renderHook(() => useSuperadminBillingUsageMetersDashboardPage({ range: 'custom', from: '2026-02-02', to: '2026-02-01' }, false), { wrapper: wrapperFactory() });
    expect(usageMetersApi.fetchUsageMeters).not.toHaveBeenCalled();
    expect(result.current.fetchStatus).toBe('idle');
  });
});
