import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminAffiliatesPayoutHistoryTable from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/components/SuperadminAffiliatesPayoutHistoryTable';
import { SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/constants/superadmin_affiliates_payout_history.constants';
import enMessages from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/locales/affiliates_payout_history_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/locales/affiliates_payout_history_hi.json';
import { MOCK_SUPERADMIN_AFFILIATE_PAYOUT_HISTORY } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/mocks/fixtures/SuperadminAffiliatesPayoutHistoryTableMockFixtures';

vi.mock('next/link', () => ({
  default: ({ href, children, className }: { href: string; children: string; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

function renderWithIntl(ui: React.ReactElement, locale: 'en' | 'hi' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe('SuperadminAffiliatesPayoutHistoryTable', () => {
  const baseProps = {
    payouts: MOCK_SUPERADMIN_AFFILIATE_PAYOUT_HISTORY,
    isPending: false,
    isError: false,
    onRetry: vi.fn(),
    searchQuery: '',
    onSearchChange: vi.fn(),
    statusFilter: SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER,
    onStatusFilterChange: vi.fn(),
    currentPage: 1,
    totalPages: 1,
    pageSize: 10,
    totalRecords: MOCK_SUPERADMIN_AFFILIATE_PAYOUT_HISTORY.length,
    onPageChange: vi.fn(),
    onPageSizeChange: vi.fn(),
    onClearFilters: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading and error states cleanly with retry action', async () => {
    const user = userEvent.setup();
    const { rerender } = renderWithIntl(<SuperadminAffiliatesPayoutHistoryTable {...baseProps} payouts={[]} isPending />);
    expect(screen.getByTestId('superadmin_affiliates-payout-history-loading-state')).toHaveAttribute('aria-busy', 'true');

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAffiliatesPayoutHistoryTable {...baseProps} payouts={[]} isError />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByTestId('superadmin_affiliates-superadmin-affiliates-payout-history-affiliates-payout-history-retry'));
    expect(baseProps.onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders empty state with clear-filters button when filters yield zero rows', async () => {
    const user = userEvent.setup();
    renderWithIntl(
      <SuperadminAffiliatesPayoutHistoryTable
        {...baseProps}
        payouts={[]}
        totalRecords={0}
        searchQuery="NoSuchPartner"
      />,
    );

    expect(screen.getByTestId('affiliates_payout_history-empty-state')).toBeInTheDocument();
    const clearButtons = screen.getAllByRole('button', { name: 'Clear Filters' });
    await user.click(clearButtons[0]!);
    expect(baseProps.onClearFilters).toHaveBeenCalledTimes(1);
  });

  it('triggers search filter, status filter, and page size callbacks on user input', async () => {
    const user = userEvent.setup();
    renderWithIntl(<SuperadminAffiliatesPayoutHistoryTable {...baseProps} />);

    await user.type(screen.getByTestId('affiliates_payout_history-search-input'), 'R');
    expect(baseProps.onSearchChange).toHaveBeenCalledWith('R');

    await user.selectOptions(screen.getByTestId('affiliates_payout_history-status-select'), 'PENDING');
    expect(baseProps.onStatusFilterChange).toHaveBeenCalledWith('PENDING');

    await user.selectOptions(screen.getByLabelText('Rows per page'), '25');
    expect(baseProps.onPageSizeChange).toHaveBeenCalledWith(25);
  });

  it('renders localized Hindi status options and table headers', () => {
    renderWithIntl(<SuperadminAffiliatesPayoutHistoryTable {...baseProps} />, 'hi');
    expect(screen.getByRole('option', { name: 'सभी स्थिति' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'भुगतान विधि' })).toBeInTheDocument();
    expect(screen.getAllByText('पूरा हुआ').length).toBeGreaterThan(0);
  });
});
