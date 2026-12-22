import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingMutations';

const { mutationConfigs } = vi.hoisted(() => ({ mutationConfigs: [] as unknown[] }));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'u1', tenantId: 't1', branchId: 'b1' },
  }),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(() => ({ data: undefined, isPending: false, isLoading: false, isFetching: false, isError: false, error: null, refetch: vi.fn() })),
  useMutation: vi.fn((config: unknown) => { mutationConfigs.push(config); return { mutate: vi.fn(), mutateAsync: vi.fn().mockResolvedValue({ success: true, message: 'Test mutation succeeded', data: null }), isPending: false, isSuccess: false, isError: false, error: null }; }),
  useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn(), setQueryData: vi.fn(), getQueryData: vi.fn() })),
}));

describe('useManagerExpenseRegisterAndReportingMutations co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useSaveExpenseMutation).toBe('function');
  });

  it('can initialize its public hook contract without executing a real backend request', () => {
    const { result } = renderHook(() => moduleUnderTest.useSaveExpenseMutation());
    expect(result.current).toBeDefined();
    expect(mutationConfigs.length).toBeGreaterThan(0);
  });
});
