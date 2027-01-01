// RESPONSIBILITY: Regression tests for Unit 31 BE-to-FE schema/URL parity, uppercase TRAINER chart filter, and sticky z-index ladder.
// DATA FLOW: Controlled BE-shaped records -> rendered chart/table -> assertions -> zero network/DB.

import type { AnchorHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AdminHrPerformanceAnalyticsTable from '@/app/frontend_admin/admin_hr/hr_performance_analytics/components/table/AdminHrPerformanceAnalyticsTable';
import AdminHrPerformanceAnalyticsCharts from '@/app/frontend_admin/admin_hr/hr_performance_analytics/components/charts/AdminHrPerformanceAnalyticsCharts';
import { ADMIN_HR_PERFORMANCE_ANALYTICS_API } from '@/app/frontend_admin/admin_hr/hr_performance_analytics/config/admin_hr_performance_analytics.url_config';
import { staffPerformanceRecordSchema } from '@/app/frontend_admin/admin_hr/hr_performance_analytics/schemas/AdminHrPerformanceAnalyticsSchemas';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));
vi.mock('next/link', () => ({ default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a href={href} {...props}>{children}</a> }));
vi.mock('next/dynamic', () => ({
  default: () => function MockChart({ series }: { series: Array<{ data: number[] }> }) {
    return <div data-testid="mock-apex-chart">{JSON.stringify(series)}</div>;
  },
}));
vi.mock('@/app/frontend_admin/admin_hr/hr_performance_analytics/hooks/useAdminHrPerformanceAnalyticsTheme', () => ({
  useAdminHrPerformanceAnalyticsTheme: () => 'light',
}));

const BE_RECORD = {
  id: '44444444-4444-4444-8444-444444444441',
  name: 'Coach Star',
  role: 'TRAINER',
  branchName: 'Main Studio',
  sessionsTaken: 14,
  ptAssignmentsCount: 3,
  membersAdded: 5,
  membersAddedAvailable: true,
  attendanceLogsCount: 20,
  attendancePct: 95,
  rating: 4.5,
  ratingCount: 2,
  ratingAvailable: true,
  status: 'EXCELLENT' as const,
};

describe('Unit 31 parity, uppercase TRAINER chart, and sticky z-index regressions', () => {
  it('accepts full backend payload shape and aligns URL config 1:1', () => {
    const parsed = staffPerformanceRecordSchema.parse(BE_RECORD);
    expect(parsed.role).toBe('TRAINER');
    expect(parsed.ratingAvailable).toBe(true);
    expect(parsed.membersAddedAvailable).toBe(true);
    expect(ADMIN_HR_PERFORMANCE_ANALYTICS_API.list).toBe('/api/v1/admin/hr/performance');
  });

  it('renders Top 5 Trainers chart when BE returns uppercase TRAINER role_code', () => {
    render(<AdminHrPerformanceAnalyticsCharts data={[BE_RECORD]} />);
    const chart = screen.getByTestId('mock-apex-chart');
    expect(chart.textContent).toContain('14');
  });

  it('enforces sticky th z-10 and drops z-10 from sticky tbody td', () => {
    const { container } = render(
      <AdminHrPerformanceAnalyticsTable data={[BE_RECORD]} sortKey="rating" sortDir="desc" onSort={vi.fn()} />,
    );
    const firstTh = container.querySelector('thead th');
    const firstTd = container.querySelector('tbody td');
    expect(firstTh?.className).toContain('z-10');
    expect(firstTh?.className).not.toContain('z-20');
    expect(firstTd?.className).not.toContain('z-10');
  });
});
