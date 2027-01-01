import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { couponsApi } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/api/superadmin_billing_coupons_management.api';
import { SUPERADMIN_COUPON_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/constants/superadmin_billing_coupons_management.constants';
import { useSuperadminBillingCouponsManagement } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/hooks/useSuperadminBillingCouponsManagement';

import type { ApiSuccess } from '@/lib/api';
import type { Coupon } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management.types';

let params: Record<string, string> = {};
vi.mock('next-intl', () => ({ useTranslations: vi.fn(() => (key: string) => key) }));
vi.mock('next/navigation', () => ({ useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn() })), usePathname: vi.fn(() => '/superadmin/coupons'), useSearchParams: vi.fn(() => new URLSearchParams()) }));
vi.mock('@/lib/usePermissions', () => ({
    usePermissions: () => ({
        can: () => true,
        user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
    }),
}));
vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/hooks/useSuperadminBillingCouponsManagementUrlState', () => ({ useSuperadminBillingCouponsManagementUrlState: vi.fn(() => ({ getParam: (key: string, fallback: string) => params[key] ?? fallback, setParam: vi.fn() })) }));
vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/hooks/useSuperadminBillingCouponsManagementUnsavedChangesGuard', () => ({ useSuperadminBillingCouponsManagementUnsavedChangesGuard: vi.fn() }));
vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/hooks/useSuperadminBillingCouponsManagementMutations', () => ({
    useSuperadminBillingCouponsManagementMutations: vi.fn(() => ({
        isMutating: false,
        handleCreateCoupon: vi.fn(),
        handleUpdateCoupon: vi.fn(),
        handleDeleteCoupon: vi.fn(),
        handleToggleRestore: vi.fn(),
        handleToggleStatus: vi.fn(),
    })),
}));
vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/api/superadmin_billing_coupons_management.api', () => ({
    couponsApi: { fetchCoupons: vi.fn() },
}));

const sampleCoupon: Coupon = {
    id: 'CPN-001',
    code: 'LAUNCH50',
    status: SUPERADMIN_COUPON_STATUS_CODES.ACTIVE,
    discountType: 'PERCENTAGE',
    discountValue: 50,
    maxUses: 100,
    currentUses: 2,
    expiryDate: '2027-12-31',
    isDeleted: false,
};

const TEST_REQUEST_ID = '00000000-0000-4000-8000-000000000001';

function createWrapper(queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
    return function Wrapper({ children }: { children: React.ReactNode }) {
        return createElement(QueryClientProvider, { client: queryClient }, children);
    };
}

describe('useSuperadminBillingCouponsManagement', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        params = {};
        const okResponse: ApiSuccess<Coupon[]> = {
            success: true,
            message: 'Coupons loaded',
            data: [sampleCoupon],
            requestId: TEST_REQUEST_ID,
        };
        vi.mocked(couponsApi.fetchCoupons).mockResolvedValue(okResponse);
    });

    it('loads coupons through scoped QueryClient keys and calculates KPI state', async () => {
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        const { result } = renderHook(() => useSuperadminBillingCouponsManagement(), { wrapper: createWrapper(queryClient) });
        await waitFor(() => expect(result.current.status).toBe('success'));
        expect(result.current.coupons).toHaveLength(1);
        expect(result.current.activeCoupons).toBe(1);
        expect(result.current.totalRedeemed).toBe(2);
        expect(result.current.totalCoupons).toBe(1);
        const cachedKeys = queryClient.getQueryCache().getAll().map((q) => q.queryKey);
        expect(cachedKeys[0]?.[1]).toEqual({ tenantId: 'tenant-1', userId: 'sa-1' });
    });

    it('propagates active URL filters into the server query', async () => {
        params = { search: 'launch', status: SUPERADMIN_COUPON_STATUS_CODES.ACTIVE };
        const { result } = renderHook(() => useSuperadminBillingCouponsManagement(), { wrapper: createWrapper() });
        await waitFor(() => expect(result.current.status).toBe('success'));
        expect(couponsApi.fetchCoupons).toHaveBeenCalledWith(expect.objectContaining({ search: 'launch', status: SUPERADMIN_COUPON_STATUS_CODES.ACTIVE }));
    });

    it('surfaces the server query error state safely', async () => {
        vi.mocked(couponsApi.fetchCoupons).mockRejectedValueOnce(new Error('coupon-api-failed'));
        const { result } = renderHook(() => useSuperadminBillingCouponsManagement(), { wrapper: createWrapper() });
        await waitFor(() => expect(result.current.status).toBe('error'));
        expect(result.current.error).toBe('ui.coupons_load_error');
        expect(result.current.coupons).toEqual([]);
    });

    it('does not fabricate records for an empty API response', async () => {
        const emptyResponse: ApiSuccess<Coupon[]> = {
            success: true,
            message: 'No coupons',
            data: [],
            requestId: TEST_REQUEST_ID,
        };
        vi.mocked(couponsApi.fetchCoupons).mockResolvedValueOnce(emptyResponse);
        const { result } = renderHook(() => useSuperadminBillingCouponsManagement(), { wrapper: createWrapper() });
        await waitFor(() => expect(result.current.status).toBe('success'));
        expect(result.current.coupons).toEqual([]);
        expect(result.current.totalCoupons).toBe(0);
    });
});
