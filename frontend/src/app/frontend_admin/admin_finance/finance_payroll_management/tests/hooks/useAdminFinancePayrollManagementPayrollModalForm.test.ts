// RESPONSIBILITY: Defines regression tests for useAdminFinancePayrollManagementPayrollModalForm.test; it verifies the owning module's behavior and does not implement production runtime behavior.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_finance/finance_payroll_management/tests/hooks/useAdminFinancePayrollManagementPayrollModalForm.test.ts)

import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAdminFinancePayrollManagementPayrollModalForm } from '@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementPayrollModalForm';

const createWrapper = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function QueryWrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
};

vi.mock('next-intl', () => ({
  useLocale: () => 'en-IN',
  useTranslations: () => (key: string) => key,
}));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ user: { id: 'user-1', tenantId: 'tenant-1' } }),
}));

const setShowPayrollModal = vi.fn();
const savePayroll = vi.fn();
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementViewModel', () => ({ useAdminFinancePayrollManagementViewModel: () => ({ showPayrollModal: true, setShowPayrollModal, savePayroll, saving: false, staff: [{ id: '22222222-2222-4222-8222-222222222201', name: 'Riya', role: 'Trainer', salary: 25000 }] }) }));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementUnsavedChangesGuard', () => ({ useAdminFinancePayrollManagementUnsavedChangesGuard: () => ({ confirmDiscardIfDirty: vi.fn().mockResolvedValue(true) }) }));

describe('useAdminFinancePayrollManagementPayrollModalForm', () => {
  it('delegates a validated payroll draft to the view-model mutation', async () => {
    savePayroll.mockReset().mockResolvedValue(undefined);
    const { result } = renderHook(() => useAdminFinancePayrollManagementPayrollModalForm(), { wrapper: createWrapper() });
    await act(async () => {
      await result.current.savePayroll({ staffId: '22222222-2222-4222-8222-222222222201', month: '2026-11', amount: 250 } as never);
    });
    expect(savePayroll).toHaveBeenCalledWith(expect.objectContaining({ staffId: '22222222-2222-4222-8222-222222222201', month: '2026-11', amount: 250 }));
  });

  it('exposes the selected staff source and closes the modal after discard confirmation', async () => {
    const { result } = renderHook(() => useAdminFinancePayrollManagementPayrollModalForm(), { wrapper: createWrapper() });
    expect(result.current.staff).toEqual([{ id: '22222222-2222-4222-8222-222222222201', name: 'Riya', role: 'Trainer', salary: 25000 }]);
    await act(async () => result.current.handleClose());
    expect(setShowPayrollModal).toHaveBeenCalledWith(false);
  });
});
