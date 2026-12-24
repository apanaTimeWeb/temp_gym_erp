"use client";
// RESPONSIBILITY: Strict 1:1 query hook tests for billing_subscription_plans (FCR-104 — plans query only).
// DATA FLOW: mocked TanStack useQuery -> useAdminSubscriptionsQueries -> single owned query & tenant-scoped key assertions.

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminSubscriptionsQueries } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansQueries';

const useQueryMock = vi.fn();
vi.mock('@tanstack/react-query', () => ({ useQuery: (...args: unknown[]) => useQueryMock(...args) }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true, user: { id: 'user-1', tenantId: 'tenant-1', role: 'admin', permissions: [] } }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/api/admin_billing_subscription_plans_api', () => ({ AdminSubscriptionsApi: { fetchPlans: vi.fn() } }));

beforeEach(() => {
  useQueryMock.mockReset();
  useQueryMock.mockImplementation((options: { queryKey: unknown[] }) => {
    const key = JSON.stringify(options.queryKey);
    if (key.includes('plans')) return { data: [{ id: 'plan-1' }], status: 'success', isPending: false, error: null, refetch: vi.fn() };
    throw new Error(`Unexpected query in plans leaf: ${key}`);
  });
});

describe('useAdminSubscriptionsQueries — plans leaf', () => {
  it('issues only the tenant-scoped plans query', () => {
    const { result } = renderHook(() => useAdminSubscriptionsQueries());
    expect(result.current.plans).toEqual([{ id: 'plan-1' }]);
    expect(result.current.plansStatus).toBe('success');
    expect(useQueryMock).toHaveBeenCalledTimes(1);
    const plansCall = useQueryMock.mock.calls[0]?.[0];
    expect(plansCall?.queryKey).toContainEqual({ tenantId: 'tenant-1', userId: 'user-1' });
  });
});
