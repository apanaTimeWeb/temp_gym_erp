import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ManagerGrievanceResolutionApi } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.api';
import * as moduleUnderTest from '@/app/frontend_manager/manager_grievances/grievance_resolution/hooks/useManagerGrievanceResolutionQueries';

const queryConfigs: Array<{ queryKey: readonly unknown[]; queryFn: () => Promise<unknown> }> = [];
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: vi.fn(() => ({ can: () => false, user: { id: 'user-1', tenantId: 'tenant-1' } })),
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn((config: { queryKey: readonly unknown[]; queryFn: () => Promise<unknown> }) => {
    queryConfigs.push(config);
    return { data: [], isPending: false, isError: false, error: null, refetch: vi.fn() };
  }),
}));
vi.mock('@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.api', () => ({
  ManagerGrievanceResolutionApi: { fetchGrievanceTickets: vi.fn() },
}));

describe('useManagerGrievanceResolutionQueries', () => {
  it('registers the tenant/branch/user-scoped owning list query and surfaces API failures', async () => {
    queryConfigs.length = 0;
    const { result } = renderHook(() => moduleUnderTest.useManagerGrievanceResolutionTickets());
    expect(result.current.data).toEqual([]);
    expect(queryConfigs).toHaveLength(1);
    expect(queryConfigs[0]?.queryKey).toEqual(['manager_grievance', 'scoped', 'tenant-1', 'all', 'user-1', 'list']);

    vi.mocked(ManagerGrievanceResolutionApi.fetchGrievanceTickets).mockResolvedValueOnce({
      success: false,
      requestId: 'req-1',
      statusCode: 500,
      errorCode: 'INTERNAL_ERROR',
      message: 'Backend unavailable',
      data: null,
    });
    await expect(queryConfigs[0]!.queryFn()).rejects.toThrow('Backend unavailable');
  });
});
