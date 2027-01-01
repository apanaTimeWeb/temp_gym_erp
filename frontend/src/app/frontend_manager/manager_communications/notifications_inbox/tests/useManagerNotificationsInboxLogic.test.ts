import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_communications/notifications_inbox/hooks/useManagerNotificationsInboxLogic';

const { queryConfigs, mutationConfigs } = vi.hoisted(() => ({ queryConfigs: [] as unknown[], mutationConfigs: [] as unknown[] }));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'tenant-1' } }),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn((config: unknown) => {
    queryConfigs.push(config);
    return { data: undefined, isPending: false, isLoading: false, isFetching: false, isError: false, error: null, refetch: vi.fn() };
  }),
  useMutation: vi.fn((config: unknown) => {
    mutationConfigs.push(config);
    return { mutate: vi.fn(), mutateAsync: vi.fn().mockResolvedValue({ success: true, message: 'OK', data: null }), isPending: false, isSuccess: false, isError: false, error: null };
  }),
  useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn(), setQueryData: vi.fn(), getQueryData: vi.fn() })),
}));
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn(), refresh: vi.fn() })),
  usePathname: vi.fn(() => '/manager'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));
vi.mock('@/components/ui/manager_confirm_provider/ManagerConfirmProvider', () => ({
  useConfirm: vi.fn(() => ({ confirm: vi.fn().mockResolvedValue(true) })),
  ManagerConfirmProvider: ({ children }: { children: unknown }) => children,
}));

describe('useManagerNotificationsInboxLogic co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerNotificationsInboxLogic).toBe('function');
  });

  it('initializes with isolated queries, mutations, and filter reset handlers', () => {
    const { result } = renderHook(() => moduleUnderTest.useManagerNotificationsInboxLogic());
    expect(result.current).toBeDefined();
    expect(typeof result.current.resetFilters).toBe('function');
    expect(typeof result.current.retryKpis).toBe('function');
    expect(queryConfigs.length + mutationConfigs.length).toBeGreaterThan(0);
  });
});
