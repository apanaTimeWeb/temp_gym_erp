import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerMembershipLifecycleApi } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.api';
import * as moduleUnderTest from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleMembershipQueries';

const { queryConfigs, mutationConfigs } = vi.hoisted(() => ({ queryConfigs: [] as Array<{ queryFn: () => Promise<unknown>; initialData?: unknown; staleTime?: number; gcTime?: number }>, mutationConfigs: [] as unknown[] }));

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn((config: { queryFn: () => Promise<unknown>; initialData?: unknown; staleTime?: number; gcTime?: number }) => { queryConfigs.push(config); return { data: undefined, isPending: false, isFetching: false, isError: false, error: null, refetch: vi.fn() }; }),
  useMutation: vi.fn((config: unknown) => { mutationConfigs.push(config); return { mutate: vi.fn(), mutateAsync: vi.fn().mockResolvedValue({ success: true, message: 'Test mutation succeeded', data: null }), isPending: false, isSuccess: false, isError: false, error: null }; }),
  useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn(), setQueryData: vi.fn(), getQueryData: vi.fn() })),
  useIsMutating: vi.fn(() => 0),
}));

describe('useManagerMembershipLifecycleMembershipQueries co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerMembershipLifecycleMembershipOverviewQuery).toBe('function');
  });

  it('omits mock initialData and throws ManagerInfrastructureDomainError when overview fetch fails', async () => {
    queryConfigs.length = 0;
    const hook = moduleUnderTest.useManagerMembershipLifecycleMembershipOverviewQuery as (...args: never[]) => unknown;
    const { result } = renderHook(() => hook());
    expect(result.current).toBeDefined();
    expect(queryConfigs.length + mutationConfigs.length).toBeGreaterThan(0);
    const config = queryConfigs[0];
    expect(config?.initialData).toBeUndefined();
    expect(config?.staleTime).toBe(60_000);
    expect(config?.gcTime).toBe(300_000);
    const spy = vi.spyOn(ManagerMembershipLifecycleApi, 'fetchMembershipOverview').mockResolvedValueOnce({ success: false, message: 'Overview unavailable', data: null });
    await expect(config?.queryFn()).rejects.toThrow(ManagerInfrastructureDomainError);
    spy.mockRestore();
  });
});
