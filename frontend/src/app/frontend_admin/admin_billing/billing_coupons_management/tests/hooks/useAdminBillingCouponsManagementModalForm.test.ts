// RESPONSIBILITY: Defines regression tests for useAdminBillingCouponsManagementModalForm.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_coupons/coupons_management/tests/hooks/useAdminBillingCouponsManagementModalForm.test.ts)

import { describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAdminCouponsModalForm } from '@/app/frontend_admin/admin_billing/billing_coupons_management/hooks/useAdminBillingCouponsManagementModalForm';

const clearIntentKey = vi.fn();
const store = { showModal: true, setShowModal: vi.fn(), editId: '0e630a4d-4415-4d9a-a30e-27ae3c4757d2', form: { code: 'SAVE10', assignedGyms: ['11111111-1111-4111-8111-111111111101'] }, saveCoupon: vi.fn(), saving: false, clearIntentKey };
vi.mock('@/app/frontend_admin/admin_billing/billing_coupons_management/hooks/useAdminBillingCouponsManagementLogic', () => ({ useAdminCouponsLogic: () => store }));
vi.mock('@/app/frontend_admin/admin_billing/billing_coupons_management/hooks/useAdminBillingCouponsManagementUnsavedChangesGuard', () => ({ useAdminBillingCouponsManagementUnsavedChangesGuard: () => ({ confirmDiscardIfDirty: vi.fn().mockResolvedValue(true) }) }));

describe('useAdminCouponsModalForm', () => {
  it('clears the edit idempotency intent after confirmed abandonment when no mutation is pending', async () => {
    const { result } = renderHook(() => useAdminCouponsModalForm());
    await act(async () => { await result.current.handleClose(); });
    expect(clearIntentKey).toHaveBeenCalledWith('update-coupon:0e630a4d-4415-4d9a-a30e-27ae3c4757d2');
    expect(store.setShowModal).toHaveBeenCalledWith(false);
  });

  it('clears the active fingerprinted write intent when exposed by logic hook', async () => {
    const clearLastWriteIntent = vi.fn();
    (store as Record<string, unknown>).clearLastWriteIntent = clearLastWriteIntent;
    try {
      const { result } = renderHook(() => useAdminCouponsModalForm());
      await act(async () => { await result.current.handleClose(); });
      expect(clearLastWriteIntent).toHaveBeenCalledTimes(1);
      expect(store.setShowModal).toHaveBeenCalledWith(false);
    } finally {
      delete (store as Record<string, unknown>).clearLastWriteIntent;
    }
  });

  it('preserves edit identity and supports gym selection with an all fallback', () => {
    const { result } = renderHook(() => useAdminCouponsModalForm());
    expect(result.current.editId).toBe('0e630a4d-4415-4d9a-a30e-27ae3c4757d2');
    expect(result.current.selectedGyms).toEqual(['11111111-1111-4111-8111-111111111101']);
    act(() => result.current.toggleGym('11111111-1111-4111-8111-111111111102'));
    expect(result.current.selectedGyms).toEqual(['11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111102']);
    act(() => result.current.toggleGym('11111111-1111-4111-8111-111111111101'));
    act(() => result.current.toggleGym('11111111-1111-4111-8111-111111111102'));
    expect(result.current.selectedGyms).toEqual(['all']);
  });
});
