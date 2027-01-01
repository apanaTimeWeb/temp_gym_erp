import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { ManagerMembershipLifecycleApi } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.api';
import * as moduleUnderTest from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/hooks/useManagerMembershipLifecycleQueries';
import { ManagerMembershipLifecycleDomainError } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleDomainError';

const { queryConfigs, mutationConfigs } = vi.hoisted(() => ({
  queryConfigs: [] as Array<{
    queryKey: readonly unknown[];
    queryFn: () => Promise<unknown>;
    staleTime?: number;
    gcTime?: number;
    placeholderData?: (prev: unknown, prevQuery?: { queryKey: readonly unknown[] }) => unknown;
  }>,
  mutationConfigs: [] as unknown[],
}));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: vi.fn(() => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'gym-1' } })),
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn((config: (typeof queryConfigs)[number]) => {
    queryConfigs.push(config);
    return { data: undefined, isPending: false, isFetching: false, isError: false, error: null, refetch: vi.fn() };
  }),
  useMutation: vi.fn((config: unknown) => {
    mutationConfigs.push(config);
    return { mutate: vi.fn(), mutateAsync: vi.fn().mockResolvedValue({ success: true, message: 'Test mutation succeeded', data: null }), isPending: false, isSuccess: false, isError: false, error: null };
  }),
  useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn(), setQueryData: vi.fn(), getQueryData: vi.fn() })),
  useIsMutating: vi.fn(() => 0),
}));

describe('useManagerMembershipLifecycleQueries co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useFetchPlans).toBe('function');
  });

  it('scopes keys, guards placeholderData, and throws ManagerMembershipLifecycleDomainError on API failure', async () => {
    queryConfigs.length = 0;
    const { result } = renderHook(() => moduleUnderTest.useFetchPlans({ page: '1' }));
    expect(result.current).toBeDefined();
    expect(queryConfigs.length + mutationConfigs.length).toBeGreaterThan(0);
    const config = queryConfigs[0];
    expect(config?.queryKey).toEqual(['manager_plans', 'gym-1', 'all', 'mgr-1', 'list', { page: '1' }]);
    expect(config?.staleTime).toBe(60_000);
    expect(config?.gcTime).toBe(300_000);
    const sentinel = { plans: [], total: 0 };
    expect(config?.placeholderData?.(sentinel, { queryKey: ['manager_plans', 'gym-1', 'all', 'mgr-1', 'list', {}] })).toBe(sentinel);
    expect(config?.placeholderData?.(sentinel, { queryKey: ['manager_plans', 'gym-2', 'all', 'mgr-1', 'list', {}] })).toBeUndefined();
    const spy = vi.spyOn(ManagerMembershipLifecycleApi, 'fetchPlans').mockResolvedValueOnce({ success: false, message: 'Backend failed', data: null });
    await expect(config?.queryFn()).rejects.toThrow(ManagerMembershipLifecycleDomainError);
    spy.mockRestore();
  });
});
