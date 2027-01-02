// RESPONSIBILITY: Defines regression tests for useAdminFinancePayrollManagementPayrollMutations.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_finance/finance_payroll_management/tests/hooks/useAdminFinancePayrollManagementPayrollMutations.test.ts)

import { PAYROLL_STATUS } from '@/app/frontend_admin/admin_finance/finance_payroll_management/constants/AdminFinancePayrollManagementConstants';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAdminFinancePayrollManagementPayrollMutations } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementPayrollMutations';
import type { Payroll, Staff } from '@/app/frontend_admin/admin_finance/finance_payroll_management/types/AdminFinancePayrollManagementTypes';

const confirm = vi.fn();
const mutationMocks = Array.from({ length: 5 }, () => ({ mutateAsync: vi.fn(), isPending: false }));
const queryClient = { invalidateQueries: vi.fn() };
const setShowPayrollModal = vi.fn();
const showToast = vi.fn();

vi.mock('@tanstack/react-query', () => ({ useMutation: vi.fn(), useQueryClient: vi.fn() }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementConfirm', () => ({ useAdminNavigationLayoutConfirm: () => ({ confirm }) }));

const staff: Staff[] = [{
  id: '22222222-2222-4222-8222-222222222201', name: 'Riya', email: 'r@example.com', phone: '9876543210', role: 'Trainer', salary: 25000,
  branch: '11111111-1111-4111-8111-111111111101', gender: 'FEMALE', joinDate: '2026-01-01', isActive: true,
}];
const payrolls: Payroll[] = [{ id: '33333333-3333-4333-8333-333333333301', staffId: '22222222-2222-4222-8222-222222222201', month: '2026-10', amount: 25000, paidAmount: 5000, pendingAmount: 20000, status: PAYROLL_STATUS.PARTIAL, staff: { name: 'Riya', role: 'Trainer' } }];

describe('useAdminFinancePayrollManagementPayrollMutations', () => {
  beforeEach(() => {
    vi.mocked(useMutation).mockReset();
    mutationMocks.forEach((m) => { m.mutateAsync.mockReset().mockResolvedValue({ message: 'ok' }); });
    mutationMocks.forEach((m) => vi.mocked(useMutation).mockReturnValueOnce(m as never));
    vi.mocked(useQueryClient).mockReturnValue(queryClient as never);
    confirm.mockReset().mockResolvedValue(true);
    setShowPayrollModal.mockReset();
    showToast.mockReset();
  });

  it('calculates pending payroll amount and routes the payload through the mutation layer', async () => {
    const { result } = renderHook(() => useAdminFinancePayrollManagementPayrollMutations(staff, payrolls, setShowPayrollModal, showToast));
    await act(async () => {
      await result.current.savePayroll({ staffId: '22222222-2222-4222-8222-222222222201', month: '2026-11', amount: 25000, paidAmount: 10000 });
    });
    expect(mutationMocks[0].mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      payload: {
        staffId: '22222222-2222-4222-8222-222222222201',
        month: '2026-11',
        amount: 2500000,
        paidAmount: 1000000,
      },
    }));
    expect(showToast).toHaveBeenCalledWith('ok', 'success', 'hr-payroll-create-success');
    expect(setShowPayrollModal).toHaveBeenCalledWith(false);
  });

  it('fails closed before confirmation when a payment exceeds the pending paise balance', async () => {
    const { result } = renderHook(() => useAdminFinancePayrollManagementPayrollMutations(staff, payrolls, setShowPayrollModal, showToast));
    await act(async () => {
      expect(await result.current.markPayrollPaid('33333333-3333-4333-8333-333333333301', 201)).toBe(false);
      expect(await result.current.markPayrollPaid('33333333-3333-4333-8333-333333333301', 0)).toBe(false);
      expect(await result.current.markPayrollPaid('33333333-3333-4333-8333-333333333301', 0.001)).toBe(false);
    });
    expect(confirm).not.toHaveBeenCalled();
    expect(mutationMocks[1].mutateAsync).not.toHaveBeenCalled();
  });

  it('calculates the remaining balance before marking an existing payroll paid', async () => {
    const { result } = renderHook(() => useAdminFinancePayrollManagementPayrollMutations(staff, payrolls, setShowPayrollModal, showToast));
    await act(async () => {
      await result.current.markPayrollPaid('33333333-3333-4333-8333-333333333301', 50);
    });
    expect(mutationMocks[1].mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      id: '33333333-3333-4333-8333-333333333301',
      payload: { paidAmount: 10000 },
    }));
  });

  it('never fires forbidden client-side advanceSalary PATCH when creating payroll for staff with an advance', async () => {
    const staffWithAdvance: Staff[] = [{ ...staff[0]!, advanceSalary: 500000 }];
    const { result } = renderHook(() => useAdminFinancePayrollManagementPayrollMutations(staffWithAdvance, payrolls, setShowPayrollModal, showToast));
    await act(async () => {
      await result.current.savePayroll({ staffId: staffWithAdvance[0]!.id, month: '2026-12', amount: 25000, paidAmount: 0, applyDeductions: false });
    });
    expect(mutationMocks[0].mutateAsync).toHaveBeenCalledTimes(1);
    expect(mutationMocks[1].mutateAsync).not.toHaveBeenCalled();
    expect(mutationMocks[2].mutateAsync).not.toHaveBeenCalled();
    expect(mutationMocks[3].mutateAsync).not.toHaveBeenCalled();
  });
});
