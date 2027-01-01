"use client";
// RESPONSIBILITY: Strict 1:1 query hook tests for billing_subscription_invoices (FCR-100 — invoices query only).
// DATA FLOW: mocked TanStack useQuery -> useAdminSubscriptionsQueries -> single owned query & tenant-scoped key assertions.

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminSubscriptionsQueries } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/hooks/useAdminBillingSubscriptionInvoicesQueries';

const { useQueryMock } = vi.hoisted(() => ({ useQueryMock: vi.fn() }));
vi.mock('@tanstack/react-query', () => ({ useQuery: (...args: unknown[]) => useQueryMock(...args) }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_invoices/api/admin_billing_subscription_invoices_api', () => ({ AdminSubscriptionsApi: { fetchInvoices: vi.fn() } }));

beforeEach(() => {
  useQueryMock.mockReset();
  useQueryMock.mockImplementation((options: { queryKey: unknown[] }) => {
    const key = JSON.stringify(options.queryKey);
    if (key.includes('invoices')) {
      return { data: { data: [{ id: 'inv-1' }], meta: { total: 25, totalPages: 3 } }, status: 'success', isPending: false, error: null, refetch: vi.fn() };
    }
    throw new Error(`Unexpected query in invoices leaf: ${key}`);
  });
});

describe('useAdminSubscriptionsQueries — invoices leaf', () => {
  it('issues only the tenant-scoped paginated invoices query', () => {
    const { result } = renderHook(() => useAdminSubscriptionsQueries(2));
    expect(result.current.invoices).toEqual([{ id: 'inv-1' }]);
    expect(result.current.invoiceTotal).toBe(25);
    expect(result.current.invoiceTotalPages).toBe(3);
    expect(result.current.invoicesStatus).toBe('success');
    expect(result.current.status).toBe('success');
    expect(useQueryMock).toHaveBeenCalledTimes(1);
    const key = JSON.stringify(useQueryMock.mock.calls[0]?.[0].queryKey);
    expect(key).toContain('invoices');
    expect(key).toContain('tenant-1');
    expect(key).toContain('admin-1');
    expect(key).toContain('"page":2');
  });
});
