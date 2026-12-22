// RESPONSIBILITY: Verifies AdminFinancePayoutsManagementMain semantic landmark, heading, tab switch, and isolated sections.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import AdminFinancePayoutsManagementMain from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/main_view/AdminFinancePayoutsManagementMain';

const mockLogic = vi.hoisted(() => ({
  activeTab: 'summary',
  retryKpis: vi.fn(),
  retryPayouts: vi.fn(),
  retryPnl: vi.fn(),
}));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_admin/admin_finance/finance_payouts_management/hooks/useAdminFinancePayoutsManagementLogic', () => ({
  useAdminPayoutsLogic: () => mockLogic,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payouts_management/components/kpis/AdminFinancePayoutsManagementKPIs', () => ({
  default: () => <div data-testid="kpis-section" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payouts_management/components/tabs/AdminFinancePayoutsManagementTabs', () => ({
  default: () => <div data-testid="tabs-section" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payouts_management/components/summary_table/AdminFinancePayoutsManagementSummaryTable', () => ({
  default: () => <div data-testid="summary-table-section" />,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payouts_management/components/pnl_statement/AdminFinancePayoutsManagementPnLStatement', () => ({
  default: () => <div data-testid="pnl-statement-section" />,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mockLogic.activeTab = 'summary';
});

describe('AdminFinancePayoutsManagementMain', () => {
  it('renders semantic main landmark, heading, KPIs, tabs, and summary table by default', () => {
    render(<AdminFinancePayoutsManagementMain />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'main.title' })).toBeInTheDocument();
    expect(screen.getByTestId('kpis-section')).toBeInTheDocument();
    expect(screen.getByTestId('tabs-section')).toBeInTheDocument();
    expect(screen.getByTestId('summary-table-section')).toBeInTheDocument();
    expect(screen.queryByTestId('pnl-statement-section')).not.toBeInTheDocument();
  });

  it('switches to P&L statement when activeTab is pnl', () => {
    mockLogic.activeTab = 'pnl';
    render(<AdminFinancePayoutsManagementMain />);
    expect(screen.getByTestId('pnl-statement-section')).toBeInTheDocument();
    expect(screen.queryByTestId('summary-table-section')).not.toBeInTheDocument();
  });
});
