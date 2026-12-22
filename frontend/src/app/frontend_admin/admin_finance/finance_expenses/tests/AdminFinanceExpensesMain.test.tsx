// RESPONSIBILITY: Verifies AdminFinanceExpensesMain landmark, EN/HI rendering, retry button, and safe 4xx/5xx error redaction.
// DATA FLOW: mocked hook state + real EN/HI messages -> AdminFinanceExpensesMain -> accessible UI assertions

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import AdminFinanceExpensesMain from '@/app/frontend_admin/admin_finance/finance_expenses/components/main_view/AdminFinanceExpensesMain';
import { AdminFinanceExpensesApiResponseError } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesApiResponse';
import { resolveAdminFinanceExpensesSafeErrorMessage } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesSafeError';
import enMessages from '@/app/frontend_admin/admin_finance/finance_expenses/locales/admin_finance_expenses_en.json';
import hiMessages from '@/app/frontend_admin/admin_finance/finance_expenses/locales/admin_finance_expenses_hi.json';

const mockLoadAll = vi.fn();
const mockLogic = {
  isError: false,
  error: '',
  loadAll: mockLoadAll,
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

vi.mock('@/app/frontend_admin/admin_finance/finance_expenses/hooks/useAdminFinanceExpensesLogic', () => ({
  useAdminFinanceLogic: () => mockLogic,
}));

vi.mock('@/app/frontend_admin/admin_finance/finance_expenses/components/date_filter/AdminFinanceExpensesDateFilterDropdown', () => ({
  AdminFinanceOverviewDateFilterDropdown: () => <div data-testid="mock-date-filter">DateFilter</div>,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_expenses/components/kpis/AdminFinanceExpensesKPIs', () => ({
  default: () => <div data-testid="mock-expenses-kpis">KPIs</div>,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_expenses/components/revenue_by_method/AdminFinanceExpensesRevenueByMethod', () => ({
  default: () => <div data-testid="mock-expenses-method">RevenueByMethod</div>,
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_expenses/components/expenses_table/AdminFinanceExpensesExpensesTable', () => ({
  default: () => <div data-testid="mock-expenses-table">ExpensesTable</div>,
}));

describe('AdminFinanceExpensesMain & SafeError', () => {
  beforeEach(() => {
    activeLocale = 'en';
    mockLogic.isError = false;
    mockLogic.error = '';
    vi.clearAllMocks();
  });

  it('renders main landmark and EN/HI h1 heading', () => {
    const { rerender } = render(<AdminFinanceExpensesMain />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: enMessages.finance.admin_finance_tabs.expenses })).toBeInTheDocument();

    activeLocale = 'hi';
    rerender(<AdminFinanceExpensesMain />);
    expect(screen.getByRole('heading', { level: 1, name: hiMessages.finance.admin_finance_tabs.expenses })).toBeInTheDocument();
  });

  it('renders safe error alert and retries on click', async () => {
    const user = userEvent.setup();
    mockLogic.isError = true;
    mockLogic.error = 'Expense ledger is restricted for this branch.';
    render(<AdminFinanceExpensesMain />);

    expect(screen.getByRole('alert')).toHaveTextContent('Expense ledger is restricted for this branch.');
    await user.click(screen.getByRole('button', { name: enMessages.finance.admin_finance_tabs.retry }));
    expect(mockLoadAll).toHaveBeenCalledTimes(1);
  });

  it('passes through safe 4xx domain messages and redacts 5xx/raw/SQL errors', () => {
    const fallback = 'Safe fallback';
    const safe403 = new AdminFinanceExpensesApiResponseError({
      success: false,
      message: 'Branch expenses are not accessible.',
      data: null,
      errorCode: 'ERR_FORBIDDEN',
      statusCode: StatusCodes.FORBIDDEN,
      requestId: '11111111-1111-4111-8111-111111111111',
    });
    const server500 = new AdminFinanceExpensesApiResponseError({
      success: false,
      message: 'Internal database outage',
      data: null,
      errorCode: 'ERR_INTERNAL',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: '22222222-2222-4222-8222-222222222222',
    });
    const unsafe400 = new AdminFinanceExpensesApiResponseError({
      success: false,
      message: 'SELECT * FROM expenses WHERE token=abc',
      data: null,
      errorCode: 'ERR_BAD_REQUEST',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: '33333333-3333-4333-8333-333333333333',
    });

    expect(resolveAdminFinanceExpensesSafeErrorMessage(safe403, fallback)).toBe('Branch expenses are not accessible.');
    expect(resolveAdminFinanceExpensesSafeErrorMessage(server500, fallback)).toBe(fallback);
    expect(resolveAdminFinanceExpensesSafeErrorMessage(unsafe400, fallback)).toBe(fallback);
    expect(resolveAdminFinanceExpensesSafeErrorMessage(new Error('Failed to fetch'), fallback)).toBe(fallback);
  });
});
