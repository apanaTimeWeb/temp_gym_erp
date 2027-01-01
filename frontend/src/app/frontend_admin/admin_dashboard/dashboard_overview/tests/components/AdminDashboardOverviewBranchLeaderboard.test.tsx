// RESPONSIBILITY: Regression tests for leaderboard sticky z-index hygiene, UUID branch fixture lookup, INR currency parity, and anti-100x formatting.
// DATA FLOW: Controlled mocks/fixtures -> leaderboard & formatter -> DOM/value assertions.

import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AdminDashboardOverviewBranchLeaderboard from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/branch_leaderboard/AdminDashboardOverviewBranchLeaderboard';
import { getAdminDashboardFixture } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/mocks/fixtures/AdminDashboardOverviewMockFixtures';
import { AdminDashboardFormatCurrency } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/AdminDashboardOverviewFormatCurrency';

vi.mock('next-intl', () => ({ useLocale: () => 'en-IN', useTranslations: () => (key: string) => key }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => '/frontend_admin/admin_dashboard/dashboard_overview',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/app/frontend_admin/admin_dashboard/dashboard_overview/hooks/useAdminDashboardOverviewLogic', () => ({
  useAdminDashboardLogic: () => ({
    stats: {
      currency: 'INR',
      branchLeaderboard: [
        { id: '11111111-1111-4111-8111-111111111101', name: 'Downtown Branch', revenue: 300000, activeMembers: 40, trend: 'up' as const },
      ],
    },
  }),
}));

describe('AdminDashboardOverviewBranchLeaderboard & UUID/INR parity', () => {
  it('keeps sticky corner th at z-10 (never z-20) and body sticky td without z-10', () => {
    const { container } = render(<AdminDashboardOverviewBranchLeaderboard />);
    const cornerTh = container.querySelector('thead th');
    const bodyStickyTd = container.querySelector('tbody tr td');
    expect(cornerTh?.className).toContain('z-10');
    expect(cornerTh?.className).not.toContain('z-20');
    expect(bodyStickyTd?.className).not.toContain('z-10');
  });

  it('resolves RFC UUID branch IDs in MSW fixtures with INR currency and formats minor units anti-100x', () => {
    const branch = getAdminDashboardFixture('11111111-1111-4111-8111-111111111101', 'this_month');
    expect(branch).not.toBeNull();
    expect(branch?.currency).toBe('INR');
    expect(branch?.branchLeaderboard[0]?.name).toBe('Downtown Branch');

    const formatted = AdminDashboardFormatCurrency(300000, 'INR', 'en-IN');
    expect(formatted).toContain('3,000');
    expect(formatted).not.toContain('3,00,000');
  });
});
