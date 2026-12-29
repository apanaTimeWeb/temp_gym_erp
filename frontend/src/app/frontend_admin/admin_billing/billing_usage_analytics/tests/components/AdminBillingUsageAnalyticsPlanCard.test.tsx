// RESPONSIBILITY: Regression tests for Usage Analytics currency fix (ISSUE-038), anti-100x minor units, and BE uppercase wire schema parity.
// DATA FLOW: Real EN messages + Usage fixtures/schemas -> PlanCard & Zod assertions.

import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_usage_analytics/locales/admin_billing_usage_analytics_en.json';
import AdminBillingUsageAnalyticsPlanCard from '@/app/frontend_admin/admin_billing/billing_usage_analytics/components/plan_card/AdminBillingUsageAnalyticsPlanCard';
import { PLAN_TIERS } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/constants/AdminBillingUsageAnalyticsConstants';
import { MOCK_ADMIN_USAGE_DATA } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/mocks/fixtures/AdminBillingUsageAnalyticsMockFixtures';
import { adminUsageDataSchema } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/schemas/AdminBillingUsageAnalyticsSchemas';
import { adminUsageUpgradeRequestSchema } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/schemas/AdminBillingUsageAnalyticsUpgradeSchemas';

describe('AdminBillingUsageAnalyticsPlanCard & BE wire parity regressions', () => {
  it('parses real backend uppercase planTier, upgrade-request status, and minor-unit INR fixture', () => {
    expect(adminUsageDataSchema.parse({
      ...MOCK_ADMIN_USAGE_DATA,
      planTier: 'GROWTH',
    })).toMatchObject({
      planTier: 'Growth',
      currency: 'INR',
      monthlyPrice: 499900,
      monthlyPriceMinor: '499900',
    });

    expect(adminUsageUpgradeRequestSchema.parse({
      requestId: '11111111-1111-4111-8111-111111111111',
      planName: 'PRO',
      status: 'PENDING',
      requestedAt: '2026-12-29T00:00:00.000Z',
    })).toMatchObject({
      planName: 'Pro',
      status: 'pending',
    });
  });

  it('renders anti-100x INR plan tier prices, dynamic USD, Custom for 0, and neutral placeholder when currency is missing', () => {
    const tiers = PLAN_TIERS.map((p) => ({ ...p, isCurrent: p.name === 'Growth' }));
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminBillingUsageAnalyticsPlanCard
          planTiers={tiers}
          currency="INR"
          onRequestUpgrade={vi.fn()}
          pendingUpgradePlan={null}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText(/₹1,999\.00/)).toBeTruthy();
    expect(screen.getByText(/₹4,999\.00/)).toBeTruthy();
    expect(screen.getByText(/₹9,999\.00/)).toBeTruthy();
    expect(screen.getByText('Custom')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminBillingUsageAnalyticsPlanCard
          planTiers={tiers}
          currency="USD"
          onRequestUpgrade={vi.fn()}
          pendingUpgradePlan={null}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText(/\$4,999\.00/)).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminBillingUsageAnalyticsPlanCard
          planTiers={tiers}
          currency={undefined}
          onRequestUpgrade={vi.fn()}
          pendingUpgradePlan={null}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getAllByText(/—/).length).toBeGreaterThanOrEqual(3);
  });
});
