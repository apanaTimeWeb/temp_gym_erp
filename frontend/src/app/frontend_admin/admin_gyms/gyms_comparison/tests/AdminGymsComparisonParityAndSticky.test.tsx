// RESPONSIBILITY: Regression tests for Unit 29 live BE-FE parity (SCREAMING_SNAKE_CASE status badge, sticky z-index ladder, schema).
// DATA FLOW: Live BE comparison wire payloads -> Zod schema & AdminGymsComparisonTable -> parity & layering assertions.

import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/app/frontend_admin/admin_gyms/gyms_comparison/locales/en.json';
import { comparisonBranchListSchema } from '@/app/frontend_admin/admin_gyms/gyms_comparison/schemas/AdminGymsComparisonSchemas';
import { AdminGymsComparisonTable } from '@/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonTable';

describe('AdminGymsComparison parity & sticky layering', () => {
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US')}`;

  it('parses BE uppercase status, minor strings, equipmentCountAvailable, and currencyCode', () => {
    const parsed = comparisonBranchListSchema.parse([
      {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Alpha Main',
        branchCode: 'CMP-A',
        location: 'Mumbai',
        status: 'ACTIVE',
        revenue: 130000,
        revenueMinor: '130000',
        expenses: 65000,
        expensesMinor: '65000',
        netProfit: 65000,
        netProfitMinor: '65000',
        studentsCount: 10,
        staffCount: 2,
        equipmentCount: 12,
        equipmentCountAvailable: true,
        currentOccupancy: 5,
        maxCapacity: 100,
        currencyCode: 'USD',
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        name: 'Beta Studio',
        branchCode: 'CMP-B',
        location: 'Pune',
        status: 'INACTIVE',
        revenue: 0,
        expenses: 0,
        studentsCount: 0,
        staffCount: 0,
        equipmentCount: 0,
        equipmentCountAvailable: true,
        currentOccupancy: 0,
        maxCapacity: 50,
        currencyCode: 'USD',
      },
    ]);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]?.currencyCode).toBe('USD');
  });

  it('renders localized Active/Inactive badges for BE uppercase status and keeps sticky th z-10 / body td no z-10', () => {
    const { container } = render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminGymsComparisonTable
          branches={[
            {
              id: '11111111-1111-4111-8111-111111111111',
              name: 'Alpha Main',
              branchCode: 'CMP-A',
              location: 'Mumbai',
              status: 'ACTIVE',
              revenue: 130000,
              expenses: 65000,
              studentsCount: 10,
              staffCount: 2,
              equipmentCount: 12,
              currentOccupancy: 5,
              maxCapacity: 100,
              currencyCode: 'USD',
            },
            {
              id: '22222222-2222-4222-8222-222222222222',
              name: 'Beta Studio',
              branchCode: 'CMP-B',
              location: 'Pune',
              status: 'INACTIVE',
              revenue: 0,
              expenses: 0,
              studentsCount: 0,
              staffCount: 0,
              equipmentCount: 0,
              currentOccupancy: 0,
              maxCapacity: 50,
              currencyCode: 'USD',
            },
          ]}
          metricFilter="all"
          formatCurrency={formatCurrency}
        />
      </NextIntlClientProvider>,
    );

    const activeBadge = screen.getByText(messages.admin_gyms_comparison.status_active);
    const inactiveBadge = screen.getByText(messages.admin_gyms_comparison.status_inactive);
    expect(activeBadge.className).toContain('bg-success-bg');
    expect(inactiveBadge.className).not.toContain('bg-success-bg');

    const firstTh = container.querySelector('thead th');
    expect(firstTh?.className).toContain('z-10');
    expect(firstTh?.className).not.toContain('z-20');
    const stickyBodyTds = container.querySelectorAll('tbody td.sticky');
    expect(stickyBodyTds.length).toBeGreaterThanOrEqual(10);
    stickyBodyTds.forEach((td) => {
      expect(td.className).not.toContain('z-10');
    });
  });
});
