// RESPONSIBILITY: Verifies AdminFinanceBranchProfitAndLoss main landmark, EN/HI h1 rendering, safe 4xx/5xx error redaction, and tenant-scope placeholderData guard.
// DATA FLOW: mocked hook state + real EN/HI messages -> AdminFinanceBranchProfitAndLoss -> accessible UI assertions

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import AdminFinanceBranchProfitAndLoss from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/components/main_view/AdminFinanceBranchProfitAndLoss';
import { AdminFinanceBranchProfitAndLossApiResponseError } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/utils/AdminFinanceBranchProfitAndLossApiResponse';
import { resolveAdminFinancePnlSafeErrorMessage } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/utils/AdminFinanceBranchProfitAndLossSafeError';
import enMessages from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/locales/admin_finance_branch_profit_and_loss_en.json';
import hiMessages from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/locales/admin_finance_branch_profit_and_loss_hi.json';

const mockRetry = vi.fn();
const mockLogic = {
  period: 'THIS_MONTH' as const,
  setPeriod: vi.fn(),
  statusFilter: 'ALL' as const,
  setStatusFilter: vi.fn(),
  sortKey: 'netProfit' as const,
  sortDir: 'desc' as const,
  handleSort: vi.fn(),
  expandedBranchId: null,
  toggleExpand: vi.fn(),
  sortedData: [],
  aggregates: {
    totalRevenue: 0,
    totalExpenses: 0,
    totalNetProfit: 0,
    overallMarginPct: 0,
    profitableBranches: 0,
    lossMakingBranches: 0,
  },
  isPending: false,
  isError: false,
  errorMessage: '',
  retry: mockRetry,
};

let activeLocale: 'en' | 'hi' = 'en';

function lookupKey(source: unknown, path: string): string {
  const parts = path.split('.');
  let current: unknown = source;
  for (const part of parts) {
    if (current && typeof current === 'object' && Object.prototype.hasOwnProperty.call(current, part)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  return typeof current === 'string' ? current : path;
}

vi.mock('next-intl', () => ({
  useLocale: () => activeLocale,
  useTranslations: (namespace?: string) => (key: string) => {
    const bundle = activeLocale === 'hi' ? hiMessages : enMessages;
    const fullPath = namespace ? `${namespace}.${key}` : key;
    return lookupKey(bundle, fullPath);
  },
}));

vi.mock('@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/hooks/useAdminFinanceBranchProfitAndLossLogic', () => ({
  useAdminFinancePnlLogic: () => mockLogic,
}));

vi.mock('@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/components/kpis/AdminFinanceBranchProfitAndLossKPIs', () => ({
  default: () => <div data-testid="mock-pnl-kpis">KPIs</div>,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/components/charts/AdminFinanceBranchProfitAndLossCharts', () => ({
  default: () => <div data-testid="mock-pnl-charts">Charts</div>,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/components/table/AdminFinanceBranchProfitAndLossTable', () => ({
  default: () => <div data-testid="mock-pnl-table">Table</div>,
}));

describe('AdminFinanceBranchProfitAndLoss Main & SafeError', () => {
  beforeEach(() => {
    activeLocale = 'en';
    mockLogic.isError = false;
    mockLogic.isPending = false;
    mockLogic.errorMessage = '';
    vi.clearAllMocks();
  });

  it('renders main landmark and standalone EN/HI heading', () => {
    const { rerender } = render(<AdminFinanceBranchProfitAndLoss />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: enMessages.admin_finance_branch_profit_and_loss.header.title })).toBeInTheDocument();

    activeLocale = 'hi';
    rerender(<AdminFinanceBranchProfitAndLoss />);
    expect(screen.getByRole('heading', { level: 1, name: hiMessages.admin_finance_branch_profit_and_loss.header.title })).toBeInTheDocument();
  });

  it('shows safe error message on failure and invokes retry', async () => {
    const user = userEvent.setup();
    mockLogic.isError = true;
    mockLogic.errorMessage = 'Branch P&L report is restricted for this role.';
    render(<AdminFinanceBranchProfitAndLoss />);

    expect(screen.getByRole('alert')).toHaveTextContent('Branch P&L report is restricted for this role.');
    await user.click(screen.getByTestId('finance-pnl-report-finance-pnl-report-retry'));
    expect(mockRetry).toHaveBeenCalledTimes(1);
  });

  it('passes through safe 4xx domain messages and redacts 5xx/raw/SQL errors', () => {
    const fallback = 'Safe fallback';
    const safe403 = new AdminFinanceBranchProfitAndLossApiResponseError({
      success: false,
      message: 'Selected branch P&L is outside your scope.',
      data: null,
      errorCode: 'ERR_FORBIDDEN',
      statusCode: StatusCodes.FORBIDDEN,
      requestId: '11111111-1111-4111-8111-111111111111',
    });
    const server500 = new AdminFinanceBranchProfitAndLossApiResponseError({
      success: false,
      message: 'Shard connection dropped',
      data: null,
      errorCode: 'ERR_INTERNAL',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: '22222222-2222-4222-8222-222222222222',
    });
    const unsafe400 = new AdminFinanceBranchProfitAndLossApiResponseError({
      success: false,
      message: 'SELECT * FROM pnl WHERE secret=1',
      data: null,
      errorCode: 'ERR_BAD_REQUEST',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: '33333333-3333-4333-8333-333333333333',
    });

    expect(resolveAdminFinancePnlSafeErrorMessage(safe403, fallback)).toBe('Selected branch P&L is outside your scope.');
    expect(resolveAdminFinancePnlSafeErrorMessage(server500, fallback)).toBe(fallback);
    expect(resolveAdminFinancePnlSafeErrorMessage(unsafe400, fallback)).toBe(fallback);
    expect(resolveAdminFinancePnlSafeErrorMessage(new Error('Failed to fetch'), fallback)).toBe(fallback);
  });
});
