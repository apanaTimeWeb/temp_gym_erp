import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';

import { ManagerMaintenanceRequestsApi } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api';
import { useManagerMaintenanceRequestsTickets } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/hooks/useManagerMaintenanceRequestsQueries';

const queryConfigs: Array<{ queryKey: readonly string[]; queryFn: () => Promise<unknown>; gcTime?: number }> = [];
vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn((config: { queryKey: readonly string[]; queryFn: () => Promise<unknown>; gcTime?: number }) => {
    queryConfigs.push(config);
    return { data: [], isPending: false, isError: false, error: null, refetch: vi.fn() };
  }),
}));
vi.mock('@/lib/api', () => ({
  getUser: vi.fn(() => ({ id: 'mgr-1', tenantId: 'gym-1' })),
}));
vi.mock('@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api', () => ({
  ManagerMaintenanceRequestsApi: { fetchMaintenanceIssues: vi.fn() },
}));

describe('useManagerMaintenanceRequestsQueries', () => {
  it('registers tenant-scoped query keys and throws ManagerInfrastructureDomainError on !response.success', async () => {
    queryConfigs.length = 0;
    const { result } = renderHook(() => useManagerMaintenanceRequestsTickets());
    expect(result.current.data).toEqual([]);
    expect(queryConfigs[0]?.queryKey).toEqual(['manager_maintenance', 'gym-1', 'mgr-1', 'list']);
    expect(queryConfigs[0]?.gcTime).toBe(300_000);

    vi.mocked(ManagerMaintenanceRequestsApi.fetchMaintenanceIssues).mockResolvedValueOnce({
      success: false,
      statusCode: 500,
      errorCode: 'INTERNAL_ERROR',
      message: 'Maintenance service unavailable',
      data: null,
      requestId: 'req-1',
    });

    await expect(queryConfigs[0]!.queryFn()).rejects.toBeInstanceOf(ManagerInfrastructureDomainError);
  });
});
