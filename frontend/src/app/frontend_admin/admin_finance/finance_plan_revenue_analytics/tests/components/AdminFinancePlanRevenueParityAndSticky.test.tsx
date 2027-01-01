// RESPONSIBILITY: Regression tests for Unit 21 live BE-FE parity (explicit row/aggregate currency, Zod numeric/string contract, sticky z-index hygiene).
// DATA FLOW: Controlled BE-shaped wire payloads -> components/schema -> parity & layering assertions.

import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import AdminFinancePlanRevenueAnalyticsTable from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/table/AdminFinancePlanRevenueAnalyticsTable';
import AdminFinancePlanRevenueAnalyticsKPIs from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/kpis/AdminFinancePlanRevenueAnalyticsKPIs';
import { planRevenueRecordSchema } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/schemas/AdminFinancePlanRevenueAnalyticsSchemas';

vi.mock('next-intl', () => ({
  useLocale: () => 'en-US',
  useTranslations: () => (key: string) => key,
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

vi.mock('@/components/ui/CopyButton', () => ({
  CopyButton: () => null,
}));

describe('AdminFinancePlanRevenueAnalytics live BE parity & sticky z-index', () => {
  it('validates BE PlanRevenueRecordResponseDto shape with currency and minor-unit mirror', () => {
    const parsed = planRevenueRecordSchema.parse({
      id: '33333333-3333-4333-8333-333333333331',
      planName: 'Annual Gold',
      tier: 'GOLD',
      currency: 'USD',
      totalRevenue: 300000,
      totalRevenueMinor: '300000',
      activeSubscriptions: 2,
      newSignups: 3,
      renewalRate: 50,
    });
    expect(parsed.currency).toBe('USD');
    expect(parsed.totalRevenueMinor).toBe('300000');
  });

  it('renders explicit row and KPI currency and keeps sticky table layering capped at z-10', () => {
    const kpiRender = render(
      <AdminFinancePlanRevenueAnalyticsKPIs
        aggregates={{
          currency: 'USD',
          totalRevenue: 300000,
          totalSubscriptions: 2,
          avgRenewalRate: 50,
          topPerformingPlanName: 'Annual Gold',
        }}
      />,
    );
    expect(kpiRender.container.textContent).toContain('$3,000.00');

    const tableRender = render(
      <AdminFinancePlanRevenueAnalyticsTable
        data={[
          {
            id: '33333333-3333-4333-8333-333333333331',
            planName: 'Annual Gold',
            tier: 'GOLD',
            currency: 'USD',
            totalRevenue: 300000,
            totalRevenueMinor: '300000',
            activeSubscriptions: 2,
            newSignups: 3,
            renewalRate: 50,
          },
        ]}
        sortKey="totalRevenue"
        sortDir="desc"
        onSort={vi.fn()}
        currentPage={1}
        totalPages={1}
        totalItems={1}
        onPageChange={vi.fn()}
      />,
    );
    expect(tableRender.container.textContent).toContain('$3,000.00');

    const cornerTh = tableRender.container.querySelector('thead th:first-child');
    const bodyTd = tableRender.container.querySelector('tbody td:first-child');
    expect(cornerTh?.className).toContain('z-10');
    expect(cornerTh?.className).not.toContain('z-20');
    expect(bodyTd?.className).not.toContain('z-10');
  });
});
