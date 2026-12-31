import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useUrlState } from '@/hooks/useUrlState';
import { invoicesApi } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api';
import { SUPERADMIN_BILLING_INVOICES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.query_keys';
import { SUPERADMIN_INVOICE_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/constants/superadmin_billing_invoices_management.constants';
import { useSuperadminBillingInvoicesManagementPage } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementPage';
import { createSuperadminBillingInvoicesManagementFormApiError } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormApiErrors';

import type { ApiSuccess } from '@/lib/api';
import type { SaaSInvoice, SuperadminBillingInvoicesTenant } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management.types';

const TEST_REQUEST_ID = '00000000-0000-4000-8000-000000000001';

vi.mock('next/navigation', () => ({
    useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn() })),
    usePathname: vi.fn(() => '/superadmin/saas-billing/invoices'),
    useSearchParams: vi.fn(() => new URLSearchParams()),
}));

vi.mock('@/hooks/useUrlState', () => ({
    useUrlState: vi.fn(() => ({
        getParam: (_key: string, fallback: string) => fallback,
        setParam: vi.fn(),
        setParams: vi.fn(),
    })),
}));

vi.mock('@/lib/usePermissions', () => ({
    usePermissions: () => ({
        can: () => true,
        user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
    }),
}));

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementManualPayment', () => ({
    useSuperadminBillingInvoicesManagementManualPayment: vi.fn(() => ({
        isLoggingPayment: false,
        handleLogManualPayment: vi.fn(),
    })),
}));

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api', () => ({
    invoicesApi: {
        fetchInvoices: vi.fn(),
        fetchTenants: vi.fn(),
    },
}));

const invoicesResponse: ApiSuccess<SaaSInvoice[]> = {
    success: true,
    message: 'Invoices loaded',
    data: [
        { id: 'INV-001', tenantId: 'gym-001', tenantName: 'Gold Gym', amount: 5000, currency: 'INR', status: SUPERADMIN_INVOICE_STATUS_CODES.PAID, issuedAt: '2026-09-01', dueDate: '2026-09-07', invoiceType: 'RECURRING', planName: 'Pro' },
        { id: 'INV-002', tenantId: 'gym-002', tenantName: 'Blue Gym', amount: 3000, currency: 'INR', status: SUPERADMIN_INVOICE_STATUS_CODES.PENDING, issuedAt: '2026-09-01', dueDate: '2026-09-07', invoiceType: 'RECURRING', planName: 'Basic' },
        { id: 'INV-003', tenantId: 'gym-003', tenantName: 'Green Gym', amount: 2000, currency: 'INR', status: SUPERADMIN_INVOICE_STATUS_CODES.PAID, issuedAt: '2026-09-01', dueDate: '2026-09-07', invoiceType: 'RECURRING', planName: 'Pro' },
    ],
    meta: { total: 3, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: TEST_REQUEST_ID,
};

const tenantsResponse: ApiSuccess<SuperadminBillingInvoicesTenant[]> = {
    success: true,
    message: 'Tenants loaded',
    data: [
        { id: 'gym-001', name: 'Gold Gym', plan: 'Pro' },
        { id: 'gym-002', name: 'Blue Gym', plan: 'Basic' },
    ],
    requestId: TEST_REQUEST_ID,
};

function createWrapper(queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })) {
    return function Wrapper({ children }: { children: React.ReactNode }) {
        return createElement(QueryClientProvider, { client: queryClient }, children);
    };
}

describe('useSuperadminBillingInvoicesManagementPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(invoicesApi.fetchInvoices).mockResolvedValue(invoicesResponse);
        vi.mocked(invoicesApi.fetchTenants).mockResolvedValue(tenantsResponse);
    });

    it('loads invoices through the real TanStack Query path and exposes server data', async () => {
        const { result } = renderHook(() => useSuperadminBillingInvoicesManagementPage(), { wrapper: createWrapper() });

        await waitFor(() => expect(result.current.isPending).toBe(false));

        expect(invoicesApi.fetchInvoices).toHaveBeenCalledWith({ range: 'this_month', page: '1', limit: '10' });
        expect(result.current.invoices).toEqual(invoicesResponse.data);
        expect(result.current.total).toBe(3);
    });

    it('uses tenant/user scoped query keys in the actual QueryClient cache', async () => {
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
        const { result } = renderHook(() => useSuperadminBillingInvoicesManagementPage(), { wrapper: createWrapper(queryClient) });

        await waitFor(() => expect(result.current.isPending).toBe(false));

        const cachedKeys = queryClient.getQueryCache().getAll().map((q) => q.queryKey);
        expect(cachedKeys).toEqual(
            expect.arrayContaining([
                SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedList({ tenantId: 'tenant-1', userId: 'sa-1' }, { range: 'this_month', page: '1', limit: '10' }),
                SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedTenants({ tenantId: 'tenant-1', userId: 'sa-1' }),
            ]),
        );
    });

    it('calculates derived revenue metrics from the API response', async () => {
        const { result } = renderHook(() => useSuperadminBillingInvoicesManagementPage(), { wrapper: createWrapper() });

        await waitFor(() => expect(result.current.totalsByCurrency.INR.totalRevenue).toBe(7000));

        expect(result.current.totalsByCurrency.INR.failedRevenue).toBe(0);
        expect(result.current.totalsByCurrency.INR.pendingRevenue).toBe(3000);
        expect(result.current.overdueCount).toBe(0);
    });

    it('masks raw runtime exceptions while surfacing safe 4xx domain errors', async () => {
        vi.mocked(invoicesApi.fetchInvoices).mockRejectedValueOnce(new Error('invoice-api-failed'));

        const { result } = renderHook(() => useSuperadminBillingInvoicesManagementPage(), { wrapper: createWrapper() });

        await waitFor(() => expect(result.current.isError).toBe(true));

        expect(result.current.error).not.toContain('invoice-api-failed');
        expect(result.current.invoices).toEqual([]);

        vi.mocked(invoicesApi.fetchInvoices).mockRejectedValueOnce(
            createSuperadminBillingInvoicesManagementFormApiError({ message: 'Billing rate limited', statusCode: StatusCodes.TOO_MANY_REQUESTS }),
        );
        const { result: domainResult } = renderHook(() => useSuperadminBillingInvoicesManagementPage(), { wrapper: createWrapper() });
        await waitFor(() => expect(domainResult.current.isError).toBe(true));
        expect(domainResult.current.error).toBe('Billing rate limited');
    });

    it('handles an empty server response without creating fake fallback rows', async () => {
        vi.mocked(invoicesApi.fetchInvoices).mockResolvedValueOnce({
            ...invoicesResponse,
            data: [],
            meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
        });

        const { result } = renderHook(() => useSuperadminBillingInvoicesManagementPage(), { wrapper: createWrapper() });

        await waitFor(() => expect(result.current.isPending).toBe(false));

        expect(result.current.invoices).toEqual([]);
        expect(result.current.filteredInvoices).toEqual([]);
        expect(result.current.total).toBe(0);
    });

    it('falls back to default date range when URL carries an unsupported range preset', async () => {
        vi.mocked(useUrlState).mockReturnValueOnce({
            getParam: (key: string, fallback: string) => (key === 'range' ? 'invalid_range' : fallback),
            setParam: vi.fn(),
        } as unknown as ReturnType<typeof useUrlState>);

        const { result } = renderHook(() => useSuperadminBillingInvoicesManagementPage(), { wrapper: createWrapper() });

        await waitFor(() => expect(result.current.isPending).toBe(false));

        expect(invoicesApi.fetchInvoices).toHaveBeenCalledWith({ range: 'this_month', page: '1', limit: '10' });
    });
});
