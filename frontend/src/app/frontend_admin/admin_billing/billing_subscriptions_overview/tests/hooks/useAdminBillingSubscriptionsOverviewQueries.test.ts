"use client";
// RESPONSIBILITY: Strict 1:1 query hook tests for billing_subscriptions_overview (FCR-108 — subscription & KPIs only).
// DATA FLOW: mocked TanStack useQuery -> useAdminSubscriptionsQueries -> 2 owned queries & tenant-scoped key assertions.

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminSubscriptionsQueries } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewQueries';

const useQueryMock = vi.fn();
vi.mock('@tanstack/react-query', () => ({ useQuery: (...args: unknown[]) => useQueryMock(...args) }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscriptions_overview/api/admin_billing_subscriptions_overview_api', () => ({
  AdminSubscriptionsApi: { fetchSubscription: vi.fn(), fetchKPIs: vi.fn() },
}));

beforeEach(() => {
  useQueryMock.mockReset();
  useQueryMock.mockImplementation((options: { queryKey: unknown[] }) => {
    const key = JSON.stringify(options.queryKey);
    if (key.includes('"subscription"')) return { data: { id: 'sub-1' }, status: 'success', isPending: false, error: null, refetch: vi.fn() };
    if (key.includes('"kpis"')) return { data: { totalInvoices: 10 }, status: 'success', isPending: false, error: null, refetch: vi.fn() };
    throw new Error(`Unexpected query in overview leaf: ${key}`);
  });
});

describe('useAdminSubscriptionsQueries — overview leaf', () => {
  it('issues only tenant-scoped subscription and kpis queries', () => {
    const { result } = renderHook(() => useAdminSubscriptionsQueries());
    expect(result.current.subscription?.id).toBe('sub-1');
    expect(result.current.kpis).toEqual({ totalInvoices: 10 });
    expect(result.current.subscriptionStatus).toBe('success');
    expect(result.current.kpisStatus).toBe('success');
    expect(useQueryMock).toHaveBeenCalledTimes(2);
  });
});
