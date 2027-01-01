// RESPONSIBILITY: Verifies AdminFinanceRevenueReportMain semantic landmark, heading, export actions, and isolated report section.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AdminFinanceRevenueReportMain from '@/app/frontend_admin/admin_finance/finance_revenue_report/components/main_view/AdminFinanceRevenueReportMain';

const handleExport = vi.fn();
const retryReport = vi.fn();
const retryBranches = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_revenue_report/state/useAdminFinanceRevenueReportStore', () => ({
  useAdminFinanceRevenueReportStore: () => ({ selectedGymId: 'all', setSelectedGymId: vi.fn() }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_revenue_report/hooks/useAdminFinanceRevenueReportBranchReference', () => ({
  useAdminFinanceRevenueReportBranchReference: () => ({ data: [{ id: '11111111-1111-4111-8111-111111111101', name: 'Main Branch' }], isPending: false, isError: false, refetch: retryBranches }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_revenue_report/hooks/useAdminFinanceRevenueReportLogic', () => ({
  useAdminFinanceRevenueReportLogic: () => ({ exportStatus: 'idle', handleExport, isDateRangeValid: true, retryReport }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_revenue_report/components/date_filter/AdminFinanceRevenueReportDateFilterDropdown', () => ({
  AdminFinanceRevenueReportDateFilterDropdown: () => <div data-testid="date-filter" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_revenue_report/components/revenue/AdminFinanceRevenueReportRevenue', () => ({
  default: () => <div data-testid="revenue-report-data" />,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('AdminFinanceRevenueReportMain', () => {
  it('renders semantic heading, filters, export controls, and isolated revenue report section', () => {
    render(<AdminFinanceRevenueReportMain />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'reports.static.revenue' })).toBeInTheDocument();
    expect(screen.getByTestId('date-filter')).toBeInTheDocument();
    expect(screen.getByTestId('revenue-report-data')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-reports-export-csv'));
    expect(handleExport).toHaveBeenCalledWith('csv');
  });
});
