// RESPONSIBILITY: Regression tests for Unit 28 live BE-FE parity (SCREAMING_SNAKE_CASE enum parsing & DetailContent per-item currency).
// DATA FLOW: BE wire shapes -> Zod schema & DetailContent component -> parity assertions.

import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { branchSchema } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/schemas/AdminGymsBranchesDirectorySchemas';
import AdminGymsBranchesDirectoryDetailContent from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/detail_content/AdminGymsBranchesDirectoryDetailContent';

vi.mock('next-intl', () => ({
  useLocale: () => 'en-IN',
  useTranslations: () => (key: string) => key,
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

describe('AdminGymsBranchesDirectory live BE parity', () => {
  it('parses BE SCREAMING_SNAKE_CASE branch, staff, and member enums plus negative net revenue', () => {
    const parsed = branchSchema.parse({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Andheri East',
      location: 'Mumbai',
      status: 'ACTIVE',
      currency: 'USD',
      revenue: -15000,
      expenses: 5000,
      studentsCount: 10,
      staffCount: 2,
      staffList: [
        { id: 's1', name: 'A', role: 'Trainer', shift: 'Morning', status: 'ON_LEAVE' },
        { id: 's2', name: 'C', role: 'Trainer', shift: 'Evening', status: 'INACTIVE' },
      ],
      studentList: [
        { id: 'm1', name: 'B', plan: 'Gold', status: 'EXPIRED', joinDate: '2026-01-01' },
        { id: 'm2', name: 'D', plan: 'Silver', status: 'FROZEN', joinDate: '2026-02-01' },
        { id: 'm3', name: 'E', plan: 'Bronze', status: 'INACTIVE', joinDate: '2026-03-01' },
      ],
    });
    expect(parsed.status).toBe('active');
    expect(parsed.currency).toBe('USD');
    expect(parsed.revenue).toBe(-15000);
    expect(parsed.staffList?.[0]?.status).toBe('on-leave');
    expect(parsed.staffList?.[1]?.status).toBe('inactive');
    expect(parsed.studentList?.[0]?.status).toBe('expired');
    expect(parsed.studentList?.[1]?.status).toBe('frozen');
    expect(parsed.studentList?.[2]?.status).toBe('inactive');
  });

  it('uses per-item currency (falling back to branch.currency) in DetailContent revenue and expense drawers', () => {
    const branch = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Andheri East',
      location: 'Mumbai',
      status: 'active' as const,
      currency: 'USD',
      revenue: 185000,
      expenses: 72000,
      studentsCount: 10,
      staffCount: 2,
      revenueItems: [{ id: 'r1', label: 'RCP-1', amount: 300000, currency: 'USD', method: 'UPI', date: '2026-12-01' }],
      expenseItems: [{ id: 'e1', label: 'Power', amount: 120000, currency: 'USD', category: 'Utilities', date: '2026-12-02' }],
    };

    const revRender = render(<AdminGymsBranchesDirectoryDetailContent branch={branch} view="revenue" />);
    expect(revRender.container.textContent).toContain('$3,000.00');
    expect(revRender.container.textContent).not.toContain('₹');

    const expRender = render(<AdminGymsBranchesDirectoryDetailContent branch={branch} view="expenses" />);
    expect(expRender.container.textContent).toContain('$1,200.00');
    expect(expRender.container.textContent).not.toContain('₹');
  });
});
