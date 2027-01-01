// RESPONSIBILITY: Verifies AdminFinancePaymentsMain preserves heading, filters, refresh action, and error alert retry wiring.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AdminFinancePaymentsMain from '@/app/frontend_admin/admin_finance/finance_payments/components/main_view/AdminFinancePaymentsMain';

const loadAll = vi.fn().mockResolvedValue(undefined);
const setSearch = vi.fn();
const setMethodFilter = vi.fn();
const setStatusFilter = vi.fn();
const mockLogic = vi.hoisted(() => ({
  isError: false,
  error: '',
}));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_payments/hooks/useAdminFinancePaymentsLogic', () => ({
  useAdminFinanceLogic: () => ({
    search: '',
    setSearch,
    methodFilter: 'All',
    setMethodFilter,
    statusFilter: 'All',
    setStatusFilter,
    isError: mockLogic.isError,
    error: mockLogic.error,
    loadAll,
  }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payments/components/date_filter/AdminFinancePaymentsDateFilterDropdown', () => ({
  AdminFinanceOverviewDateFilterDropdown: () => <div data-testid="date-filter" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payments/components/kpis/AdminFinancePaymentsKPIs', () => ({
  default: () => <div data-testid="kpis-section" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payments/components/revenue_by_method/AdminFinancePaymentsRevenueByMethod', () => ({
  default: () => <div data-testid="revenue-by-method-section" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payments/components/payments_table/AdminFinancePaymentsPaymentsTable', () => ({
  default: () => <div data-testid="payments-table-section" />,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mockLogic.isError = false;
  mockLogic.error = '';
});

describe('AdminFinancePaymentsMain', () => {
  it('renders semantic heading, filters, and all isolated sections', () => {
    render(<AdminFinancePaymentsMain />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'finance.admin_finance_tabs.payments' })).toBeInTheDocument();
    expect(screen.getByTestId('date-filter')).toBeInTheDocument();
    expect(screen.getByTestId('kpis-section')).toBeInTheDocument();
    expect(screen.getByTestId('revenue-by-method-section')).toBeInTheDocument();
    expect(screen.getByTestId('payments-table-section')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('finance.admin_finance_tabs.text_3a82474c4f'), { target: { value: 'INV-1' } });
    expect(setSearch).toHaveBeenCalledWith('INV-1');

    fireEvent.click(screen.getByLabelText('finance.admin_finance_tabs.text_1e5fcf297b'));
    expect(loadAll).toHaveBeenCalledTimes(1);
  });

  it('shows accessible error alert with retry when query fails', () => {
    mockLogic.isError = true;
    mockLogic.error = 'Unable to load payments';
    render(<AdminFinancePaymentsMain />);
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to load payments');
    fireEvent.click(screen.getByRole('button', { name: 'finance.admin_finance_tabs.retry' }));
    expect(loadAll).toHaveBeenCalledTimes(1);
  });
});
