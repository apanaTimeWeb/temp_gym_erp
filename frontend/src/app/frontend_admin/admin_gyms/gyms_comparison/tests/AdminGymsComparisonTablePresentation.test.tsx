// RESPONSIBILITY: Verifies presentation and responsive matrix rendering for AdminGymsComparisonTable.
// DATA FLOW: Controlled branch fixtures + NextIntlClientProvider -> AdminGymsComparisonTable presentation -> assertions.

import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/app/frontend_admin/admin_gyms/gyms_comparison/locales/en.json';
import { AdminGymsComparisonTable } from '@/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonTable';
import type { ComparisonBranch } from '@/app/frontend_admin/admin_gyms/gyms_comparison/types/AdminGymsComparisonTypes';

const mockBranches: ComparisonBranch[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Andheri East Gym',
    branchCode: 'AND-01',
    location: 'Mumbai Suburbs',
    status: 'active',
    revenue: 185000,
    expenses: 95000,
    studentsCount: 420,
    staffCount: 18,
    equipmentCount: 45,
    currentOccupancy: 120,
    maxCapacity: 200,
    openingTime: '06:00',
    closingTime: '22:00',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Bandra West Gym',
    branchCode: 'BAN-02',
    location: 'South Mumbai',
    status: 'active',
    revenue: 142000,
    expenses: 61000,
    studentsCount: 310,
    staffCount: 12,
    equipmentCount: 38,
    currentOccupancy: 85,
    maxCapacity: 150,
    openingTime: '06:00',
    closingTime: '22:00',
  },
];

describe('AdminGymsComparisonTable', () => {
  const formatCurrency = (val: number) => `INR ${val.toLocaleString('en-IN')}`;

  it('renders all branches and metrics matrix in default "all" filter', () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminGymsComparisonTable
          branches={mockBranches}
          metricFilter="all"
          formatCurrency={formatCurrency}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText('Side-by-Side Detailed Benchmark Matrix')).toBeInTheDocument();
    expect(screen.getByText('Comparison Metric')).toBeInTheDocument();
    expect(screen.getByText('Andheri East Gym')).toBeInTheDocument();
    expect(screen.getByText('Bandra West Gym')).toBeInTheDocument();

    expect(screen.getByText('Monthly Collections')).toBeInTheDocument();
    expect(screen.getByText('Operating Expenses')).toBeInTheDocument();
    expect(screen.getByText('Net Operating Profit')).toBeInTheDocument();
    expect(screen.getByText('INR 1,85,000')).toBeInTheDocument();

    expect(screen.getByText('Active Members')).toBeInTheDocument();
    expect(screen.getByText('420 Members')).toBeInTheDocument();
    expect(screen.getByText('310 Members')).toBeInTheDocument();
  });

  it('filters to only financial rows when metricFilter is "financial"', () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminGymsComparisonTable
          branches={mockBranches}
          metricFilter="financial"
          formatCurrency={formatCurrency}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText('Monthly Collections')).toBeInTheDocument();
    expect(screen.getByText('Net Operating Profit')).toBeInTheDocument();
    expect(screen.queryByText('Active Members')).not.toBeInTheDocument();
    expect(screen.queryByText('Equipments Tracked')).not.toBeInTheDocument();
  });

  it('filters to only operations rows when metricFilter is "operations"', () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminGymsComparisonTable
          branches={mockBranches}
          metricFilter="operations"
          formatCurrency={formatCurrency}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.queryByText('Monthly Collections')).not.toBeInTheDocument();
    expect(screen.queryByText('Net Operating Profit')).not.toBeInTheDocument();
    expect(screen.getByText('Active Members')).toBeInTheDocument();
    expect(screen.getByText('Equipments Tracked')).toBeInTheDocument();
    expect(screen.getByText('Operating Hours')).toBeInTheDocument();
  });

  it('passes each branch currencyCode to formatCurrency for mixed-currency comparisons (BUG-0376)', () => {
    const mixed: ComparisonBranch[] = [
      { ...mockBranches[0]!, currencyCode: 'INR', revenue: 100000, expenses: 20000 },
      { ...mockBranches[1]!, currencyCode: 'USD', revenue: 5000, expenses: 1000 },
    ];
    const fmt = (val: number, code?: string) => `${code ?? 'INR'} ${(val / 100).toFixed(2)}`;
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminGymsComparisonTable branches={mixed} metricFilter="financial" formatCurrency={fmt} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('INR 1000.00')).toBeInTheDocument();
    expect(screen.getByText('USD 50.00')).toBeInTheDocument();
  });
});
