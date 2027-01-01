import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { ManagerMaintenanceRequestsApi } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api';
import { useManagerMaintenanceRequestsTickets } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/hooks/useManagerMaintenanceRequestsQueries';
import { ManagerMaintenanceRequestsDomainError } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/utils/ManagerMaintenanceRequestsDomainError';

interface CapturedQueryConfig {
  queryKey: readonly string[];
  queryFn: () => Promise<unknown>;
  gcTime?: number;
  placeholderData?: (prev: unknown, prevQuery?: { queryKey: readonly unknown[] }) => unknown;
}

const queryConfigs: CapturedQueryConfig[] = [];
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn((config: CapturedQueryConfig) => {
    queryConfigs.push(config);
    return { data: [], isPending: false, isError: false, error: null, refetch: vi.fn() };
  }),
}));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: vi.fn(() => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'gym-1' } })),
}));
vi.mock('@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api', () => ({
  ManagerMaintenanceRequestsApi: { fetchMaintenanceIssues: vi.fn() },
}));

describe('useManagerMaintenanceRequestsQueries', () => {
  it('registers tenant/branch/user-scoped keys, guards placeholderData, and throws ManagerMaintenanceRequestsDomainError', async () => {
    queryConfigs.length = 0;
    const { result } = renderHook(() => useManagerMaintenanceRequestsTickets());
    expect(result.current.data).toEqual([]);
    expect(queryConfigs[0]?.queryKey).toEqual(['manager_maintenance', 'gym-1', 'all', 'mgr-1', 'list']);
    expect(queryConfigs[0]?.gcTime).toBe(300_000);

    const sentinel = [{ id: 'm-prev' }];
    expect(
      queryConfigs[0]?.placeholderData?.(sentinel, { queryKey: ['manager_maintenance', 'gym-1', 'all', 'mgr-1', 'list'] }),
    ).toBe(sentinel);
    expect(
      queryConfigs[0]?.placeholderData?.(sentinel, { queryKey: ['manager_maintenance', 'gym-2', 'all', 'mgr-1', 'list'] }),
    ).toBeUndefined();

    vi.mocked(ManagerMaintenanceRequestsApi.fetchMaintenanceIssues).mockResolvedValueOnce({
      success: false,
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      errorCode: 'INTERNAL_ERROR',
      message: 'Maintenance service unavailable',
      data: null,
      requestId: 'req-1',
    });

    await expect(queryConfigs[0]!.queryFn()).rejects.toBeInstanceOf(ManagerMaintenanceRequestsDomainError);
  });
});
