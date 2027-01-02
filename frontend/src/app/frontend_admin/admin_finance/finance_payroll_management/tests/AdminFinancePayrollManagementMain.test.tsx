// RESPONSIBILITY: Verifies AdminFinancePayrollManagementMain semantic landmark, heading, and isolated sections.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import AdminFinancePayrollManagementMain from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/main_view/AdminFinancePayrollManagementMain';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/components/kpis/AdminFinancePayrollManagementKPIs', () => ({
  default: () => <div data-testid="payroll-kpis-section" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/components/payroll_table/AdminFinancePayrollManagementPayrollTable', () => ({
  default: () => <div data-testid="payroll-table-section" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/components/payroll_modal/AdminFinancePayrollManagementPayrollModal', () => ({
  default: () => <div data-testid="payroll-modal-section" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/components/payment_modal/AdminFinancePayrollManagementPaymentModal', () => ({
  default: () => <div data-testid="payment-modal-section" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_management/components/reverse_modal/AdminFinancePayrollManagementReverseModal', () => ({
  default: () => <div data-testid="reverse-modal-section" />,
}));

afterEach(() => cleanup());

describe('AdminFinancePayrollManagementMain', () => {
  it('renders semantic main landmark, heading, and all isolated payroll sections', () => {
    render(<AdminFinancePayrollManagementMain />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'hr.admin_hr_tabs.tab_payroll' })).toBeInTheDocument();
    expect(screen.getByTestId('payroll-kpis-section')).toBeInTheDocument();
    expect(screen.getByTestId('payroll-table-section')).toBeInTheDocument();
    expect(screen.getByTestId('payroll-modal-section')).toBeInTheDocument();
    expect(screen.getByTestId('payment-modal-section')).toBeInTheDocument();
    expect(screen.getByTestId('reverse-modal-section')).toBeInTheDocument();
  });
});
