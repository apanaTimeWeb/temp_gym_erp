// RESPONSIBILITY: Regression test proving FE<->BE parity for finance_expenses (FCR-050/051, Rule 118 badges, numeric/string *Minor, sticky z-index).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import AdminFinanceOverviewExpensesTable from '@/app/frontend_admin/admin_finance/finance_expenses/components/expenses_table/AdminFinanceExpensesExpensesTable';
import { expenseSchema } from '@/app/frontend_admin/admin_finance/finance_expenses/schemas/AdminFinanceExpensesSchemas';

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

vi.mock('next-intl', () => ({
  useLocale: () => 'en-IN',
  useTranslations: () => (key: string) => key,
}));

const mockHookState = {
  expenses: [
    {
      id: '55555555-5555-4555-8555-555555555551',
      currency: 'INR',
      amount: 8500000,
      amountMinor: 8500000,
      taxAmountMinor: 1530000,
      category: 'RENT',
      branchId: '11111111-1111-4111-8111-111111111101',
      branchName: 'Downtown Main',
      date: '2026-12-01',
      notes: 'December rent',
      recordedBy: 'Admin',
      status: 'APPROVED',
      paymentMode: 'BANK_TRANSFER',
    },
    {
      id: '55555555-5555-4555-8555-555555555552',
      currency: undefined,
      amount: 120000,
      category: 'MARKETING',
      branchId: '11111111-1111-4111-8111-111111111102',
      branchName: 'Westside Gym',
      date: '2026-12-02',
      notes: 'Rejected ad',
      recordedBy: 'Admin',
      status: 'REJECTED',
    },
  ],
  totalExpenses: 2,
  totalExpenseAmount: 8500000,
  expensesCurrency: 'INR',
  hasMixedCurrencies: false,
  expenseCategory: 'All',
  expensePage: 1,
  setExpenseCategory: vi.fn(),
  setExpensePage: vi.fn(),
  expensesStatus: 'success',
  loadAll: vi.fn(),
};

vi.mock('@/app/frontend_admin/admin_finance/finance_expenses/hooks/useAdminFinanceExpensesLogic', () => ({
  useAdminFinanceLogic: () => mockHookState,
}));

describe('finance_expenses FE/BE parity & sticky z-index', () => {
  it('accepts both numeric (live BE DTO) and string amountMinor/taxAmountMinor in Zod schema', () => {
    const base = {
      id: '55555555-5555-4555-8555-555555555551',
      currency: 'INR',
      amount: 8500000,
      category: 'RENT',
      branchId: '11111111-1111-4111-8111-111111111101',
      date: '2026-12-01',
      recordedBy: null,
    };
    expect(expenseSchema.safeParse({ ...base, amountMinor: 8500000, taxAmountMinor: 1530000 }).success).toBe(true);
    expect(expenseSchema.safeParse({ ...base, amountMinor: '8500000', taxAmountMinor: '1530000' }).success).toBe(true);
    // Live BE payload with nullable optional fields (BUG-0111)
    expect(expenseSchema.safeParse({
      ...base,
      title: null,
      notes: null,
      recordedByUserId: null,
      vendor: null,
      billNumber: null,
      approvedBy: null,
      receiptUrl: null,
      paymentMode: null,
      status: 'APPROVED',
    }).success).toBe(true);
  });

  it('maps uppercase BE categories, Rule 118 status badges, explicit currency anti-100x, and sticky z-index', () => {
    const { container } = renderWithQuery(<AdminFinanceOverviewExpensesTable />);

    const cornerTh = container.querySelector('thead th');
    expect(cornerTh?.className).toContain('z-10');
    expect(cornerTh?.className).not.toContain('z-20');

    const bodyRows = container.querySelectorAll('tbody tr');
    const firstTd = bodyRows[0]?.querySelector('td');
    expect(firstTd?.className).toContain('sticky');
    expect(firstTd?.className).not.toContain('z-10');

    // Uppercase RENT maps to rent label (not other)
    const badges = screen.getAllByTestId('finance-overview-finance-overview-expenses-table-status-badge');
    expect(badges[0]?.textContent).toBe('finance.AdminAuditRepair.rent');
    expect(badges[1]?.textContent).toBe('finance.AdminAuditRepair.marketing');

    // Rule 118 status badge colors
    expect(within(bodyRows[0] as HTMLElement).getByText('APPROVED').className).toContain('bg-success-bg');
    expect(within(bodyRows[1] as HTMLElement).getByText('REJECTED').className).toContain('bg-danger-bg');

    // Anti-100x INR formatted when currency present, '—' when omitted
    expect(bodyRows[0]?.textContent).toContain('₹85,000.00');
    expect(bodyRows[1]?.textContent).toContain('—');
    expect(bodyRows[1]?.textContent).not.toContain('₹1,200.00');
  });

  it('shows approve/reject buttons strictly for PENDING rows and hides them for DRAFT rows', () => {
    const prev = mockHookState.expenses;
    mockHookState.expenses = [
      { ...prev[0]!, id: 'exp-draft', status: 'DRAFT' },
      { ...prev[0]!, id: 'exp-pending', status: 'PENDING' },
    ];
    try {
      renderWithQuery(<AdminFinanceOverviewExpensesTable />);
      expect(screen.queryByTestId('expense-approve-exp-draft')).not.toBeInTheDocument();
      expect(screen.queryByTestId('expense-reject-exp-draft')).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId('expense-approve-exp-pending'));
      expect(screen.getByTestId('expense-confirm-dialog')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('expense-confirm-cancel'));
      expect(screen.queryByTestId('expense-confirm-dialog')).not.toBeInTheDocument();
      expect(screen.getByTestId('expense-reject-exp-pending')).toBeInTheDocument();
    } finally {
      mockHookState.expenses = prev;
    }
  });
});
