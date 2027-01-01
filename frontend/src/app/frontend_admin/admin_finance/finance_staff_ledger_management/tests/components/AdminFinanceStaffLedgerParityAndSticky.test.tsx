// RESPONSIBILITY: Regression tests for Unit 26 live BE-FE parity (currency propagation, negative balance schema, sticky/modal z-index).
// DATA FLOW: BE wire shapes -> Zod schemas & UI components -> parity and layering assertions.

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ledgerEntrySchema, financeStaffLedgerSummarySchema, staffSchema } from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/schemas/AdminFinanceStaffLedgerManagementSchemas';
import AdminFinanceStaffLedgerManagementLedgerTable from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/components/ledger_table/AdminFinanceStaffLedgerManagementLedgerTable';
import AdminNavigationLayoutConfirmModal from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/components/feedback/AdminFinanceStaffLedgerManagementConfirmModal';

vi.mock('next-intl', () => ({
  useLocale: () => 'en-IN',
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/app/frontend_admin/admin_finance/finance_staff_ledger_management/hooks/useAdminFinanceStaffLedgerManagementLedgerLogic', () => ({
  useAdminFinanceStaffLedgerManagementLedgerLogic: () => ({
    selectedStaffId: '22222222-2222-4222-8222-222222222201',
    setSelectedStaffId: vi.fn(),
    selectedStaff: null,
    staffOptions: [{ value: '22222222-2222-4222-8222-222222222201', label: 'Priya Singh' }],
    sortedLedger: [
      {
        id: 'le-usd-1',
        staffId: '22222222-2222-4222-8222-222222222201',
        date: '2026-12-03T10:00:00Z',
        type: 'Advance Given',
        credit: 0,
        debit: 5000,
        balance: -5000,
        currency: 'USD',
      },
    ],
    loading: false,
    error: '',
    retryLedger: vi.fn(),
    staffStatus: 'success',
    staffError: '',
    retryStaff: vi.fn(),
    sortKey: 'date',
    sortDir: 'asc',
    handleSort: vi.fn(),
  }),
}));

describe('AdminFinanceStaffLedgerManagement parity & layering', () => {
  it('parses BE SCREAMING_SNAKE_CASE ledger entries, signed balances, and currency metadata', () => {
    const entry = ledgerEntrySchema.parse({
      id: 'le-1',
      staffId: 's1',
      date: '2026-12-03T10:00:00Z',
      type: 'ADVANCE_GIVEN',
      credit: 0,
      debit: 5000,
      balance: -5000,
      currency: 'USD',
      balanceMinor: '-5000',
    });
    expect(entry.type).toBe('Advance Given');
    expect(entry.balance).toBe(-5000);
    expect(entry.currency).toBe('USD');

    const summary = financeStaffLedgerSummarySchema.parse({
      totalSalaryThisMonth: 5000000,
      totalSalaryPaid: 3000000,
      totalSalaryDue: 2000000,
      totalAdvanceGiven: 500000,
      pendingPaymentsCount: 1,
      totalStaff: 1,
      activeStaff: 1,
      totalPayrollThisMonth: 5000000,
      paidCount: 0,
      pendingCount: 1,
      currency: 'USD',
      hasMixedCurrencies: true,
    });
    expect(summary.currency).toBe('USD');
    expect(summary.hasMixedCurrencies).toBe(true);
  });

  it('uses row currency in LedgerTable and enforces sticky th z-10 / body td no z-10', () => {
    const { container } = render(<AdminFinanceStaffLedgerManagementLedgerTable />);
    const firstTh = container.querySelector('thead th');
    const firstTd = container.querySelector('tbody td');
    expect(firstTh?.className).toContain('z-10');
    expect(firstTh?.className).not.toContain('z-20');
    expect(firstTd?.className).not.toContain('z-10');
    expect(container.textContent).toContain('$50.00');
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

  it('normalizes backend uppercase salaryType enums (BUG-0142)', () => {
    const baseStaff = {
      id: 'c2000000-0000-4000-8000-000000000002',
      name: 'Neha Nair',
      email: 'neha@phase1.test',
      phone: '9876543210',
      role: 'General Trainer',
      salary: 3000000,
      branch: 'Phase1 HQ',
      gender: 'FEMALE',
      joinDate: '2026-01-01',
      isActive: true,
    };
    const monthly = staffSchema.safeParse({ ...baseStaff, salaryType: 'MONTHLY' });
    const daily = staffSchema.safeParse({ ...baseStaff, salaryType: 'DAILY' });
    const invalid = staffSchema.safeParse({ ...baseStaff, salaryType: 'WEEKLY' });
    expect(monthly.success && monthly.data.salaryType).toBe('Monthly');
    expect(daily.success && daily.data.salaryType).toBe('Daily');
    expect(invalid.success).toBe(false);
  });
});
