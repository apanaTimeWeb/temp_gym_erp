// RESPONSIBILITY: Regression tests for Subscriptions Overview KPIs & fixtures covering ISSUE-038 currency fix, anti-100x minor units, missing currency placeholder, and skeleton loader.
// DATA FLOW: Real EN messages + overview fixtures -> KPIs component -> DOM assertions.

import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/locales/admin_billing_subscriptions_overview_en.json';
import AdminSubscriptionsManagementKPIs from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/kpis/AdminBillingSubscriptionsOverviewKPIs';
import {
  MOCK_CURRENT_SUBSCRIPTION,
  MOCK_SUBSCRIPTION_KPI,
} from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/mocks/fixtures/AdminBillingSubscriptionsOverviewMockFixtures';
import {
  currentSubscriptionSchema,
  subscriptionKpiDataSchema,
} from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/schemas/AdminBillingSubscriptionsOverviewSchemas';

describe('AdminBillingSubscriptionsOverviewKPIs regressions', () => {
  it('validates overview mock fixtures in minor units with explicit ISO-4217 currency', () => {
    expect(currentSubscriptionSchema.parse(MOCK_CURRENT_SUBSCRIPTION)).toMatchObject({
      currency: 'INR',
      monthlyPrice: 499900,
      monthlyPriceMinor: '499900',
      annualPrice: 4999000,
      annualPriceMinor: '4999000',
    });
    expect(subscriptionKpiDataSchema.parse(MOCK_SUBSCRIPTION_KPI)).toMatchObject({
      currency: 'INR',
      monthlySpend: 499900,
      nextBillingAmount: 499900,
      savedWithAnnual: 999800,
    });
  });

  it('renders anti-100x INR KPIs, dynamic USD KPIs, and neutral placeholder when currency is missing', () => {
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSubscriptionsManagementKPIs
          logic={{ kpis: MOCK_SUBSCRIPTION_KPI, kpisStatus: 'success', kpisError: null, retryKpis: vi.fn() }}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getAllByText('₹4,999.00')).toHaveLength(2);
    expect(screen.getByText('₹9,998.00')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSubscriptionsManagementKPIs
          logic={{
            kpis: { ...MOCK_SUBSCRIPTION_KPI, currency: 'USD', monthlySpend: 9900, nextBillingAmount: 9900, savedWithAnnual: 19800 },
            kpisStatus: 'success',
            kpisError: null,
            retryKpis: vi.fn(),
          }}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getAllByText('$99.00')).toHaveLength(2);
    expect(screen.getByText('$198.00')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSubscriptionsManagementKPIs
          logic={{
            kpis: { ...MOCK_SUBSCRIPTION_KPI, currency: undefined },
            kpisStatus: 'success',
            kpisError: null,
            retryKpis: vi.fn(),
          }}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getAllByText('—')).toHaveLength(3);
  });

  it('renders accessible 6-card skeleton grid while pending', () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSubscriptionsManagementKPIs
          logic={{ kpis: undefined, kpisStatus: 'pending', kpisError: null, retryKpis: vi.fn() }}
        />
      </NextIntlClientProvider>,
    );
    const region = screen.getByTestId('subscriptions-management-subscriptions-management-kp-is-status-region');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Loading billing summary…')).toBeTruthy();
    expect(region.querySelectorAll('.bg-skeleton-base').length).toBeGreaterThanOrEqual(18);
  });
});
