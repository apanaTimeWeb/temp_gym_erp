// RESPONSIBILITY: Regression tests for Unit 34 numeric minor-unit Zod parity, currency display in KPIs/Table, and sticky z-index ladder.
// DATA FLOW: Controlled BE-shaped member & summary payloads -> Zod/Table/KPIs -> assertions -> zero network/DB.

import type { AnchorHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import AdminMembersDirectoryTable from '@/app/frontend_admin/admin_members/members_directory/components/table/AdminMembersDirectoryTable';
import AdminMembersDirectoryKPIs from '@/app/frontend_admin/admin_members/members_directory/components/kpis/AdminMembersDirectoryKPIs';
import { adminMemberSchema, adminMembersSummarySchema } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchemas';

const { mockUseLogic, mockUseStore } = vi.hoisted(() => ({ mockUseLogic: vi.fn(), mockUseStore: vi.fn() }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en-IN' }));
vi.mock('next/link', () => ({ default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a href={href} {...props}>{children}</a> }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
vi.mock('@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryLogic', () => ({ useAdminMembersLogic: () => mockUseLogic() }));
vi.mock('@/app/frontend_admin/admin_members/members_directory/state/useAdminMembersDirectoryStore', () => ({ useAdminMembersStore: () => mockUseStore() }));

const BE_MEMBER = {
  id: '20000000-0000-4000-8000-000000000001',
  name: 'Fixture Member One',
  email: 'f***@example.test',
  phone: '98****3210',
  branchId: '10000000-0000-4000-8000-000000000001',
  branchName: 'Fixture Main Branch',
  planName: 'Annual Pro',
  status: 'ACTIVE',
  joinDate: '2026-01-15',
  expiryDate: '2027-01-15',
  pendingAmount: 150000,
  pendingAmountMinor: 150000,
  currency: 'INR',
  gender: 'MALE',
  isBlacklisted: false,
};

const BE_SUMMARY = {
  totalMembers: 10,
  activeMembers: 8,
  expiredMembers: 1,
  pendingMembers: 2,
  expiringThisWeek: 1,
  expiringThisMonth: 3,
  totalOutstanding: 450000,
  totalOutstandingMinor: 450000,
  currency: 'INR',
  hasMixedCurrencies: false,
  newThisMonth: 2,
};

describe('Unit 34 BE numeric minor-unit Zod parity, currency display, and sticky z-index regressions', () => {
  it('parses BE numeric pendingAmountMinor and totalOutstandingMinor without crashing Zod', () => {
    const m = adminMemberSchema.parse(BE_MEMBER);
    const s = adminMembersSummarySchema.parse(BE_SUMMARY);
    expect(m.status).toBe('active');
    expect(m.gender).toBe('Male');
    expect(m.pendingAmountMinor).toBe(150000);
    expect(m.currency).toBe('INR');
    expect(s.totalOutstandingMinor).toBe(450000);
    expect(s.currency).toBe('INR');
  });

  it('renders formatted currency (not em-dash) in KPIs and Table and enforces sticky z-10/no-z-10 ladder', () => {
    const parsedMember = adminMemberSchema.parse(BE_MEMBER);
    const parsedSummary = adminMembersSummarySchema.parse(BE_SUMMARY);
    mockUseStore.mockReturnValue({
      search: '', statusFilter: 'all', branchFilter: 'all', expiryFilter: 'all', genderFilter: 'all', planFilter: 'all',
      currentPage: 1, setCurrentPage: vi.fn(), setStatusFilter: vi.fn(), setExpiryFilter: vi.fn(),
    });
    mockUseLogic.mockReturnValue({
      members: [parsedMember], allFilteredCount: 1, totalPages: 1, status: 'success', retryMembers: vi.fn(),
      summary: parsedSummary, summaryStatus: 'success', retrySummary: vi.fn(),
    });

    const kpiView = render(<AdminMembersDirectoryKPIs />);
    expect(kpiView.container.textContent).toContain('4,500');
    kpiView.unmount();

    const tableView = render(<AdminMembersDirectoryTable />);
    expect(tableView.container.textContent).toContain('1,500');
    expect(tableView.container.querySelector('thead th')?.className).toContain('z-10');
    expect(tableView.container.querySelector('thead th')?.className).not.toContain('z-20');
    expect(tableView.container.querySelector('tbody td')?.className).not.toContain('z-10');
  });
});
