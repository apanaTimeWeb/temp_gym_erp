import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchSuperadminSystemOpsSummary } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/api/superadmin_system_ops_overview.api';
import { SUPERADMIN_SYSTEM_OPS_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/api/superadmin_system_ops_overview.query_keys';
import { useSuperadminSystemOpsOverviewSummary } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/hooks/useSuperadminSystemOpsOverviewSummary';
import { SUPERADMIN_SYSTEM_OPS_SUMMARY_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/mocks/SuperadminSystemOpsOverviewMockFixtures';

import type { SuperadminSystemOpsSummary } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/types/superadmin_system_ops_overview_status.types';
import type { ApiResponse } from '@/lib/api';
import type { ReactNode } from 'react';

const sessionState = vi.hoisted(() => ({
  user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'superadmin', tenantId: 'tenant-1' },
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: sessionState.user }),
}));

vi.mock('@/app/frontend_superadmin/superadmin_system_ops/system_ops_overview/api/superadmin_system_ops_overview.api', () => ({
  fetchSuperadminSystemOpsSummary: vi.fn(),
}));

describe('useSuperadminSystemOpsOverviewSummary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionState.user = { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'superadmin', tenantId: 'tenant-1' };
  });

  it('executes the scoped hook query contract and reaches a successful query state', async () => {
    vi.mocked(fetchSuperadminSystemOpsSummary).mockResolvedValue({
      success: true,
      message: 'ok',
      data: SUPERADMIN_SYSTEM_OPS_SUMMARY_MOCK_FIXTURE,
      requestId: 'test-request-id',
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminSystemOpsOverviewSummary(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.isError).toBe(false);
    expect(result.current.data?.data).toEqual(SUPERADMIN_SYSTEM_OPS_SUMMARY_MOCK_FIXTURE);
    expect(client.getQueryData(SUPERADMIN_SYSTEM_OPS_OVERVIEW_QUERY_KEYS.scopedSummary({ tenantId: 'tenant-1', userId: 'sa-1', role: 'superadmin' }))).toBeDefined();
  });

  it('treats a resolved API failure envelope as a query error and masks SQL/5xx details', async () => {
    const failure: ApiResponse<SuperadminSystemOpsSummary> = {
      success: false,
      message: 'SELECT * FROM system_health failed',
      data: null,
      errorCode: 'TEST_FAILURE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      requestId: 'test-summary',
    };
    vi.mocked(fetchSuperadminSystemOpsSummary).mockResolvedValue(failure);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminSystemOpsOverviewSummary(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
    expect(result.current.error?.message).toBe('ui.system_operations_data_could_not_be_loaded_e9f8223');
  });
});
