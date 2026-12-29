// RESPONSIBILITY: Regression tests for Unit 39 sticky z-index layering, multi-currency rendering, and BE masked shape parity.
// DATA FLOW: Rendered table + USD/INR BE rows -> assertions.

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AdminSalesMembershipsAllMemberships from '@/app/frontend_admin/admin_sales/sales_memberships/components/all_memberships/AdminSalesMembershipsAllMemberships';
import { memberSchema } from '@/app/frontend_admin/admin_sales/sales_memberships/schemas/AdminSalesMembershipsSchemas';
import { useAdminSalesLogic } from '@/app/frontend_admin/admin_sales/sales_memberships/hooks/useAdminSalesMembershipsLogic';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${JSON.stringify(values)}` : key,
  useLocale: () => 'en-US',
}));

vi.mock('@/components/ui/CopyButton', () => ({
  CopyButton: () => <button type="button">copy</button>,
}));

vi.mock('@/app/frontend_admin/admin_sales/sales_memberships/hooks/useAdminSalesMembershipsLogic', () => ({
  useAdminSalesLogic: vi.fn(),
}));

describe('sales_memberships sticky layering, multi-currency & BE parity', () => {
  it('uses z-10 on sticky thead th (no z-20), drops z-10 on tbody td, and formats row.currencyCode instead of hardcoded INR', () => {
    vi.mocked(useAdminSalesLogic).mockReturnValue({
      isCustomRangeBlocked: false,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      search: '',
      setSearch: vi.fn(),
      currentPage: 1,
      setCurrentPage: vi.fn(),
      membershipFilter: 'all',
      setMembershipFilter: vi.fn(),
      allMemberships: [
        {
          id: '11111111-1111-4111-8111-111111111101',
          memberId: '11111111-1111-4111-8111-111111111102',
          name: 'Aarav Rao',
          email: 'a***@gym.local',
          phone: '••••••3210',
          gender: 'MALE',
          branch: 'Downtown Main',
          planId: '11111111-1111-4111-8111-111111111103',
          plan: { id: '11111111-1111-4111-8111-111111111103', name: 'Gold Annual', tier: 'GOLD' },
          billingCycle: 'ANNUAL',
          status: 'ACTIVE',
          joinDate: '2026-12-01',
          expiryDate: '2027-11-30',
          currencyCode: 'USD',
          paidAmount: 25000,
          paidAmountMinor: '25000',
          pendingAmount: 5000,
          pendingAmountMinor: '5000',
          createdAt: '2026-12-01T06:00:00.000Z',
        },
      ],
      allMembershipsTotal: 1,
      allMembershipsStatus: 'success',
      allMembershipsError: '',
      retryAllMemberships: vi.fn(),
      membershipKpiCounts: { active: 1, expiringSoon: 0, expired: 0 },
      membershipKpiCountsPending: false,
      membershipKpiCountsError: false,
      retryMembershipKpiCounts: vi.fn(),
    });

    const { container } = render(<AdminSalesMembershipsAllMemberships />);
    const firstTh = container.querySelector('thead th');
    const firstTd = container.querySelector('tbody td');
    expect(firstTh?.className).toContain('z-10');
    expect(firstTh?.className).not.toContain('z-20');
    expect(firstTd?.className).not.toContain('z-10');
    expect(screen.getByText('$250.00')).toBeInTheDocument();
  });

  it('validates masked BE membership payload including minor strings and currencyCode', () => {
    const sample = {
      id: '11111111-1111-4111-8111-111111111101',
      memberId: '11111111-1111-4111-8111-111111111102',
      name: 'Aarav Rao',
      email: 'a***@gym.local',
      phone: '••••••3210',
      gender: 'MALE',
      branch: 'Downtown Main',
      planId: '11111111-1111-4111-8111-111111111103',
      plan: { id: '11111111-1111-4111-8111-111111111103', name: 'Gold Annual', tier: 'GOLD' },
      billingCycle: 'ANNUAL',
      status: 'EXPIRED',
      joinDate: '2026-01-01',
      expiryDate: '2026-12-01',
      currencyCode: 'INR',
      paidAmount: 250000,
      paidAmountMinor: '250000',
      pendingAmount: 0,
      pendingAmountMinor: '0',
      createdAt: '2026-01-01T06:00:00.000Z',
    };
    expect(memberSchema.parse(sample)).toEqual(sample);
  });
});
