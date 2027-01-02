// RESPONSIBILITY: Regression tests for Unit 19 live BE-FE parity (Zod numeric/string minor units, DTO allowlist, explicit currency, sticky z-index, ConfirmModal z-30).
// DATA FLOW: Controlled BE-shaped wire payloads -> Zod/API/components -> parity & layering assertions.

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AdminFinancePayrollManagementPayrollTable from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/payroll_table/AdminFinancePayrollManagementPayrollTable';
import AdminNavigationLayoutConfirmModal from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/feedback/AdminFinancePayrollManagementConfirmModal';
import {
  AdminFinancePayrollManagementApi,
  payrollCalculationBreakdownSchema,
} from '@/app/frontend_admin/admin_finance/finance_payroll_management/api/admin_finance_payroll_management_api';
import { payrollSchema } from '@/app/frontend_admin/admin_finance/finance_payroll_management/schemas/AdminFinancePayrollManagementSchemas';
import { PAYROLL_STATUS } from '@/app/frontend_admin/admin_finance/finance_payroll_management/constants/AdminFinancePayrollManagementConstants';

const setPaymentModalMock = vi.fn();
const apiFetchMock = vi.hoisted(() => vi.fn());

vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementApiResponse', () => ({
  adminFinancePayrollManagementApiFetch: apiFetchMock,
}));

vi.mock('next-intl', () => ({
  useLocale: () => 'en-US',
  useTranslations: () => (key: string) => key,
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

vi.mock('@/components/ui/CopyButton', () => ({
  CopyButton: () => null,
}));

vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementDialogFocus', () => ({
  useAdminFinancePayrollManagementDialogFocus: () => undefined,
}));

vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/hooks/useAdminFinancePayrollManagementViewModel', () => ({
  useAdminFinancePayrollManagementViewModel: () => ({
    payrolls: [
      {
        id: '77777777-7777-4777-8777-777777777771',
        staffId: '22222222-2222-4222-8222-222222222221',
        branchId: '11111111-1111-4111-8111-111111111111',
        month: '2026-12',
        amount: 500000,
        totalMinor: 500000,
        paidAmount: 200000,
        paidMinor: 200000,
        pendingAmount: 300000,
        pendingMinor: 300000,
        currency: 'USD',
        status: PAYROLL_STATUS.PARTIAL,
        paidAt: '2026-12-10T10:00:00.000Z',
        paymentMode: 'BANK_TRANSFER',
        notes: null,
        referenceCode: 'PR-2026-12-001',
        staff: { name: 'Rahul Sharma', role: 'MANAGER' },
      },
    ],
    currentPage: 1,
    setCurrentPage: vi.fn(),
    setPaymentModal: setPaymentModalMock,
    setShowPayrollModal: vi.fn(),
    payrollStatus: 'success',
    payrollError: '',
    retryPayroll: vi.fn(),
    totalPayrolls: 1,
    staff: [{ id: '22222222-2222-4222-8222-222222222221', salary: 500000 }],
    payrollSortKey: 'month',
    payrollSortDir: 'desc',
    setPayrollSort: vi.fn(),
  }),
}));

describe('AdminFinancePayrollManagement live BE parity & z-index hygiene', () => {
  it('accepts both numeric and string minor-unit fields from BE PayrollResponseDto', () => {
    const base = {
      id: '77777777-7777-4777-8777-777777777771',
      staffId: '22222222-2222-4222-8222-222222222221',
      branchId: '11111111-1111-4111-8111-111111111111',
      month: '2026-12',
      amount: 5000000,
      paidAmount: 3000000,
      pendingAmount: 2000000,
      currency: 'INR',
      status: PAYROLL_STATUS.PARTIAL,
      paidAt: null,
      paymentMode: null,
      notes: null,
      referenceCode: null,
    };

    const parsedNum = payrollSchema.parse({
      ...base,
      totalMinor: 5000000,
      paidMinor: 3000000,
      pendingMinor: 2000000,
    });
    expect(parsedNum.totalMinor).toBe(5000000);
    expect(parsedNum.paidAt).toBeUndefined();
    expect(parsedNum.paymentMode).toBeUndefined();

    const parsedStr = payrollSchema.parse({
      ...base,
      totalMinor: '5000000',
      paidMinor: '3000000',
      pendingMinor: '2000000',
    });
    expect(parsedStr.totalMinor).toBe('5000000');
  });

  it('strips non-whitelisted fields from createPayroll and updatePayroll bodies', async () => {
    apiFetchMock.mockResolvedValue({ success: true, message: 'ok', requestId: 'req-1', data: {} });

    await AdminFinancePayrollManagementApi.createPayroll({
      id: 'should-strip',
      staffId: '22222222-2222-4222-8222-222222222221',
      month: '2026-12',
      amount: 500000,
      paidAmount: 200000,
      pendingAmount: 300000,
      status: PAYROLL_STATUS.PARTIAL,
      paidAt: '2026-12-10T10:00:00.000Z',
      staff: { name: 'Rahul', role: 'MANAGER' },
    }, '123e4567-e89b-42d3-a456-426614174000');

    const postBody = JSON.parse(String(apiFetchMock.mock.calls[0]?.[1]?.body));
    expect(postBody).toEqual({
      staffId: '22222222-2222-4222-8222-222222222221',
      month: '2026-12',
      amount: 500000,
      paidAmount: 200000,
    });

    await AdminFinancePayrollManagementApi.updatePayroll(
      '77777777-7777-4777-8777-777777777771',
      { paidAmount: 300000, pendingAmount: 200000, status: PAYROLL_STATUS.PARTIAL },
      '123e4567-e89b-42d3-a456-426614174001',
    );

    const patchBody = JSON.parse(String(apiFetchMock.mock.calls[1]?.[1]?.body));
    expect(patchBody).toEqual({ paidAmount: 300000 });
  });

  it('uses explicit row currency and keeps sticky table layering capped at z-10', () => {
    const { container } = render(<AdminFinancePayrollManagementPayrollTable />);
    expect(container.textContent).toContain('$5,000.00');
    expect(container.textContent).toContain('$2,000.00');
    expect(container.textContent).toContain('$3,000.00');

    const cornerTh = container.querySelector('thead th:first-child');
    const bodyTd = container.querySelector('tbody td:first-child');
    expect(cornerTh?.className).toContain('z-10');
    expect(cornerTh?.className).not.toContain('z-20');
    expect(bodyTd?.className).not.toContain('z-10');
  });

  it('renders ConfirmModal overlay at design-system z-30', () => {
    render(
      <AdminNavigationLayoutConfirmModal
        isOpen
        title="Confirm"
        message="Proceed?"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const overlay = screen.getByTestId('admin_navigation-admin-confirm-modal-overlay');
    expect(overlay.className).toContain('z-30');
    expect(overlay.className).not.toContain('z-50');
  });

  it('parses optional openAdvances from backend payroll breakdown response', () => {
    const parsed = payrollCalculationBreakdownSchema.parse({
      staffId: '22222222-2222-4222-8222-222222222221',
      month: '2026-12',
      currency: 'INR',
      daysInMonth: 31,
      baseSalaryMinor: 500000,
      approvedLeaveDays: 0,
      dailyRateMinor: 16129,
      leaveDeductionMinor: 0,
      openAdvanceIds: ['adv-1'],
      openAdvances: [{ id: 'adv-1', amountMinor: 200000 }],
      advanceDeductionMinor: 200000,
      completedPtSessions: 2,
      completedPtValueMinor: 200000,
      ptCommissionRateBps: 1000,
      ptCommissionMinor: 20000,
      netPayableMinor: 320000,
    });
    expect(parsed.openAdvances).toEqual([{ id: 'adv-1', amountMinor: 200000 }]);
  });
});
