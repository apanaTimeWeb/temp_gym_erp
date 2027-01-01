import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { couponsApi } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/api/superadmin_billing_coupons_management.api';
import { useSuperadminBillingCouponsManagementCouponRedemptions } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/hooks/useSuperadminBillingCouponsManagementCouponRedemptions';

import type { ApiFailure, ApiSuccess } from '@/lib/api';
import type { RedemptionRecord } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management.types';
import type { ReactNode } from 'react';

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/api/superadmin_billing_coupons_management.api', () => ({ couponsApi: { fetchRedemptions: vi.fn() } }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
  }),
}));

describe('useSuperadminBillingCouponsManagementCouponRedemptions', () => {
  it('fetches redemptions for a selected coupon using the API facade object contract', async () => {
    const okRedemptions: ApiSuccess<RedemptionRecord[]> = {
      success: true,
      message: 'ok',
      data: [],
      requestId: '00000000-0000-4000-8000-000000000002',
    };
    vi.mocked(couponsApi.fetchRedemptions).mockResolvedValue(okRedemptions);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminBillingCouponsManagementCouponRedemptions('coupon-test-1'), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(couponsApi.fetchRedemptions).toHaveBeenCalledWith('coupon-test-1');
    expect(result.current.data?.data).toEqual([]);
  });

  it('does not request redemptions while the coupon ID is null', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    renderHook(() => useSuperadminBillingCouponsManagementCouponRedemptions(null), { wrapper });
    expect(couponsApi.fetchRedemptions).not.toHaveBeenCalled();
  });

  it('treats a resolved API failure envelope as a query error', async () => {
    const failedRedemptions: ApiFailure = {
      success: false,
      message: 'redemptions unavailable',
      data: null,
      errorCode: 'TEST_FAILURE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      requestId: '00000000-0000-4000-8000-000000000003',
    };
    vi.mocked(couponsApi.fetchRedemptions).mockResolvedValue(failedRedemptions);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminBillingCouponsManagementCouponRedemptions('coupon-test-1'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });
});
