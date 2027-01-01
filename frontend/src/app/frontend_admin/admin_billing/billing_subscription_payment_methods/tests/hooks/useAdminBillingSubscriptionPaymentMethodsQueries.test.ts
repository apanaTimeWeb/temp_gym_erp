"use client";
// RESPONSIBILITY: Strict 1:1 query hook tests for billing_subscription_payment_methods (FCR-036 — payment methods query only).
// DATA FLOW: mocked TanStack useQuery -> useAdminSubscriptionsQueries -> single owned query & tenant-scoped key assertions.

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminSubscriptionsQueries } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/hooks/useAdminBillingSubscriptionPaymentMethodsQueries';

const useQueryMock = vi.fn();
vi.mock('@tanstack/react-query', () => ({ useQuery: (...args: unknown[]) => useQueryMock(...args) }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true, user: { id: 'user-1', tenantId: 'tenant-1', role: 'admin', permissions: [] } }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/api/admin_billing_subscription_payment_methods_api', () => ({ AdminSubscriptionsApi: { fetchPaymentMethods: vi.fn() } }));

beforeEach(() => {
  useQueryMock.mockReset();
  useQueryMock.mockImplementation((options: { queryKey: unknown[] }) => {
    const key = JSON.stringify(options.queryKey);
    if (key.includes('payment-methods')) return { data: [{ id: 'pm-1' }], status: 'success', isPending: false, error: null, refetch: vi.fn() };
    throw new Error(`Unexpected query in payment methods leaf: ${key}`);
  });
});

describe('useAdminSubscriptionsQueries — payment methods leaf', () => {
  it('issues only the tenant-scoped payment-methods query', () => {
    const { result } = renderHook(() => useAdminSubscriptionsQueries());
    expect(result.current.paymentMethods).toEqual([{ id: 'pm-1' }]);
    expect(result.current.paymentMethodsStatus).toBe('success');
    expect(useQueryMock).toHaveBeenCalledTimes(1);
    const pmCall = useQueryMock.mock.calls[0]?.[0];
    expect(pmCall?.queryKey).toContainEqual({ tenantId: 'tenant-1', userId: 'user-1' });
  });
});
