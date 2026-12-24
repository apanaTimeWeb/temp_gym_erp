// RESPONSIBILITY: Verifies AdminFinanceProfitAndLossReportMain semantic landmark, heading, export actions, and isolated report section.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AdminFinanceProfitAndLossReportMain from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/main_view/AdminFinanceProfitAndLossReportMain';

const handleExport = vi.fn();
const retryReport = vi.fn();
const retryBranches = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/state/useAdminFinanceProfitAndLossReportStore', () => ({
  useAdminFinanceProfitAndLossReportStore: () => ({ selectedGymId: 'all', setSelectedGymId: vi.fn() }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/hooks/useAdminFinanceProfitAndLossReportBranchReference', () => ({
  useAdminFinanceProfitAndLossReportBranchReference: () => ({ data: [{ id: '11111111-1111-4111-8111-111111111101', name: 'Main Branch' }], isPending: false, isError: false, refetch: retryBranches }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/hooks/useAdminFinanceProfitAndLossReportLogic', () => ({
  useAdminFinanceProfitAndLossReportLogic: () => ({ exportStatus: 'idle', handleExport, isDateRangeValid: true, retryReport }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/date_filter/AdminFinanceProfitAndLossReportDateFilterDropdown', () => ({
  AdminFinanceProfitAndLossReportDateFilterDropdown: () => <div data-testid="date-filter" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/pnl/AdminFinanceProfitAndLossReportPnL', () => ({
  default: () => <div data-testid="pnl-report-data" />,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('AdminFinanceProfitAndLossReportMain', () => {
  it('renders semantic heading, filters, export controls, and isolated P&L report section', () => {
    render(<AdminFinanceProfitAndLossReportMain />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'reports.static.p_l' })).toBeInTheDocument();
    expect(screen.getByTestId('date-filter')).toBeInTheDocument();
    expect(screen.getByTestId('pnl-report-data')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('admin-reports-export-csv'));
    expect(handleExport).toHaveBeenCalledWith('csv');
  });
});
