// RESPONSIBILITY: Regression tests for Unit 24 live BE-FE parity (paymentMode SCREAMING_SNAKE_CASE normalization, DTO allowlist, ConfirmModal z-30).
// DATA FLOW: UI form payload -> API client body serialization -> parity & modal layering assertions.

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AdminFinanceSalaryAdvanceManagementApi } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/api/admin_finance_salary_advance_management_api';
import AdminNavigationLayoutConfirmModal from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/components/feedback/AdminFinanceSalaryAdvanceManagementConfirmModal';

const apiFetchMock = vi.hoisted(() => vi.fn());

vi.mock('@/app/frontend_admin/admin_finance/finance_salary_advance_management/utils/AdminFinanceSalaryAdvanceManagementApiResponse', () => ({
  adminFinanceSalaryAdvanceManagementApiFetch: apiFetchMock,
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

describe('AdminFinanceSalaryAdvanceManagement live BE parity & z-index hygiene', () => {
  it('normalizes paymentMode to SCREAMING_SNAKE_CASE and strips non-whitelisted fields', async () => {
    apiFetchMock.mockResolvedValue({ success: true, message: 'ok', requestId: 'r1', data: null });

    await AdminFinanceSalaryAdvanceManagementApi.giveAdvance({
      staffId: '22222222-2222-4222-8222-222222222221',
      amount: 500000,
      paymentMode: 'Bank Transfer',
      notes: 'Advance',
      status: 'DISBURSED',
      id: 'should-strip',
    }, '123e4567-e89b-42d3-a456-426614174000');

    const body1 = JSON.parse(String(apiFetchMock.mock.calls[0]?.[1]?.body));
    expect(body1).toEqual({
      staffId: '22222222-2222-4222-8222-222222222221',
      amount: 500000,
      paymentMode: 'BANK_TRANSFER',
      notes: 'Advance',
    });

    await AdminFinanceSalaryAdvanceManagementApi.giveAdvance({
      staffId: '22222222-2222-4222-8222-222222222221',
      amount: 100000,
      paymentMode: 'Cash',
    }, '123e4567-e89b-42d3-a456-426614174001');

    const body2 = JSON.parse(String(apiFetchMock.mock.calls[1]?.[1]?.body));
    expect(body2.paymentMode).toBe('CASH');
  });

  it('renders ConfirmModal overlay at design-system z-30', () => {
    render(
      <AdminNavigationLayoutConfirmModal
        isOpen
        title="Confirm Advance"
        message="Proceed?"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const overlay = screen.getByTestId('admin_navigation-admin-confirm-modal-overlay');
    expect(overlay.className).toContain('z-30');
    expect(overlay.className).not.toContain('z-50');
  });
});
