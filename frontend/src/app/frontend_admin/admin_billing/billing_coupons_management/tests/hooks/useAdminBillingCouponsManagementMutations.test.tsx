// RESPONSIBILITY: Defines regression tests for useAdminBillingCouponsManagementMutations.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_coupons/coupons_management/tests/hooks/useAdminBillingCouponsManagementMutations.test.tsx)

import { describe, expect, it, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminCouponsApi } from '@/app/frontend_admin/admin_billing/billing_coupons_management/api/admin_billing_coupons_management_api';
import { useAdminCouponsMutations } from '@/app/frontend_admin/admin_billing/billing_coupons_management/hooks/useAdminBillingCouponsManagementMutations';

import { adminToast } from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/feedback/AdminBillingCouponsManagementToastService';
import { AdminBillingCouponsManagementApiResponseError } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementApiResponse';
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_coupons_management/components/feedback/AdminBillingCouponsManagementToastService', () => ({ adminToast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/app/frontend_admin/admin_billing/billing_coupons_management/api/admin_billing_coupons_management_api', () => ({
  AdminCouponsApi: {
    createCoupon: vi.fn().mockResolvedValue({ message: 'ok' }),
    updateCoupon: vi.fn().mockResolvedValue({ message: 'ok' }),
    deleteCoupon: vi.fn().mockResolvedValue({ message: 'ok' }),
    toggleCoupon: vi.fn().mockResolvedValue({ message: 'ok' })
  },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe('useAdminCouponsMutations', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('executes the mutation through the module API boundary', async () => {
    const { result } = renderHook(() => useAdminCouponsMutations(), { wrapper });
    await act(async () => { await result.current.createMutation.mutateAsync({ id: 'id-1', staffId: 'e15f94aa-9e60-4630-89a0-e14512e5cedd', planId: 'plan-1', permission: 'view', enabled: true, payload: {}, data: {}, planName: 'Pro', intentId: 'intent-1', idempotencyKey: 'idem-1' } as never); });
    await waitFor(() => expect(AdminCouponsApi.createCoupon).toHaveBeenCalled());
    // QueryClient is local to the wrapper; the production hook explicitly invalidates both list and KPI query families.
    expect(result.current.createMutation.isSuccess).toBe(true);
  });

  it('uses a localized fallback even when the backend response contains private details', async () => {
    const rawMessage = 'SQL backend trace private credential';
    vi.mocked(AdminCouponsApi.createCoupon).mockRejectedValueOnce(new Error(rawMessage));
    const { result } = renderHook(() => useAdminCouponsMutations(), { wrapper });
    await act(async () => { await expect(result.current.createMutation.mutateAsync({ payload: {}, idempotencyKey: 'coupon-private', intentId: 'create-private' } as never)).rejects.toThrow(rawMessage); });
    await waitFor(() => expect(adminToast.error).toHaveBeenCalledWith('coupons.AdminRepair.requestFailed', 'admin-error-000fe5d6ed'));
    expect(JSON.stringify(vi.mocked(adminToast.error).mock.calls)).not.toContain('private credential');
  });

  it('surfaces a safe 4xx domain message while still hiding unsafe 5xx internals', async () => {
    vi.mocked(AdminCouponsApi.updateCoupon).mockRejectedValueOnce(new AdminBillingCouponsManagementApiResponseError({
      success: false,
      message: 'Expired coupons cannot be edited',
      data: null,
      errorCode: 'ADMIN_API_CONFLICT',
      statusCode: 409,
      requestId: '11111111-1111-4111-8111-111111111111',
    }));
    const { result } = renderHook(() => useAdminCouponsMutations(), { wrapper });
    await act(async () => {
      await expect(result.current.updateMutation.mutateAsync({ id: '0e630a4d-4415-4d9a-a30e-27ae3c4757d2', payload: {}, idempotencyKey: 'k1', intentId: 'i1' })).rejects.toThrow('Expired coupons cannot be edited');
    });
    await waitFor(() => expect(adminToast.error).toHaveBeenCalledWith('Expired coupons cannot be edited', 'admin-error-1bf98dcfe1'));

    vi.mocked(AdminCouponsApi.deleteCoupon).mockRejectedValueOnce(new AdminBillingCouponsManagementApiResponseError({
      success: false,
      message: 'SELECT * FROM secrets leaked',
      data: null,
      errorCode: 'ERR_INTERNAL',
      statusCode: 500,
      requestId: '22222222-2222-4222-8222-222222222222',
    }));
    await act(async () => {
      await expect(result.current.deleteMutation.mutateAsync({ id: '0e630a4d-4415-4d9a-a30e-27ae3c4757d2', idempotencyKey: 'k2' })).rejects.toThrow();
    });
    await waitFor(() => expect(adminToast.error).toHaveBeenCalledWith('coupons.AdminRepair.requestFailed', 'admin-error-aedbe2342a'));
  });
});
