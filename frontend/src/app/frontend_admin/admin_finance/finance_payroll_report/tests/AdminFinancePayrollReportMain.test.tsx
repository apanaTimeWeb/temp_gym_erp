// RESPONSIBILITY: Verifies AdminFinancePayrollReportMain semantic landmark, heading, export actions, and isolated report section.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AdminFinancePayrollReportMain from '@/app/frontend_admin/admin_finance/finance_payroll_report/components/main_view/AdminFinancePayrollReportMain';

const handleExport = vi.fn();
const retryReport = vi.fn();
const retryBranches = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_report/state/useAdminFinancePayrollReportStore', () => ({
  useAdminFinancePayrollReportStore: () => ({ selectedGymId: 'all', setSelectedGymId: vi.fn() }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_report/hooks/useAdminFinancePayrollReportBranchReference', () => ({
  useAdminFinancePayrollReportBranchReference: () => ({ data: [{ id: '11111111-1111-4111-8111-111111111101', name: 'Main Branch' }], isPending: false, isError: false, refetch: retryBranches }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_report/hooks/useAdminFinancePayrollReportLogic', () => ({
  useAdminFinancePayrollReportLogic: () => ({ exportStatus: 'idle', handleExport, isDateRangeValid: true, retryReport }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_report/components/date_filter/AdminFinancePayrollReportDateFilterDropdown', () => ({
  AdminFinancePayrollReportDateFilterDropdown: () => <div data-testid="date-filter" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payroll_report/components/payroll/AdminFinancePayrollReportPayroll', () => ({
  default: () => <div data-testid="payroll-report-data" />,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('AdminFinancePayrollReportMain', () => {
  it('renders semantic heading, filters, export controls, and isolated payroll report section', () => {
    render(<AdminFinancePayrollReportMain />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'reports.static.payroll' })).toBeInTheDocument();
    expect(screen.getByTestId('date-filter')).toBeInTheDocument();
    expect(screen.getByTestId('payroll-report-data')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-reports-export-csv'));
    expect(handleExport).toHaveBeenCalledWith('csv');
  });
});
