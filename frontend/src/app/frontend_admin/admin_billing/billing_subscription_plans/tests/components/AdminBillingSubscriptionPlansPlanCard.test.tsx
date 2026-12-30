// RESPONSIBILITY: Regression tests for Subscription Plans cards covering ISSUE-038 currency fix, anti-100x minor units, MOCK_SAAS_PLANS Zod parity, skeleton loader, and CTA states.
// DATA FLOW: Real EN messages + SaaSPlan fixtures -> PlanCard/PlanCards -> DOM assertions.

import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { z } from 'zod';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscription_plans/locales/admin_billing_subscription_plans_en.json';
import AdminSubscriptionsManagementPlanCard from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/plan_cards/AdminBillingSubscriptionPlansPlanCard';
import AdminSubscriptionsManagementPlanCards from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/plan_cards/AdminBillingSubscriptionPlansPlanCards';
import { MOCK_SAAS_PLANS } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/mocks/fixtures/AdminBillingSubscriptionPlansMockFixtures';
import { saaSPlanSchema } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/schemas/AdminBillingSubscriptionPlansSchemas';

describe('AdminBillingSubscriptionPlansPlanCard & PlanCards regressions', () => {
  it('validates MOCK_SAAS_PLANS in minor units with explicit ISO-4217 currency', () => {
    const parsed = z.array(saaSPlanSchema).parse(MOCK_SAAS_PLANS);
    expect(parsed).toHaveLength(4);
    expect(parsed[1]).toMatchObject({
      name: 'Growth',
      currency: 'INR',
      monthlyPrice: 499900,
      monthlyPriceMinor: '499900',
      annualPrice: 4999000,
      annualPriceMinor: '4999000',
    });
  });

  it('renders anti-100x INR price, dynamic USD price, Custom for 0, and neutral placeholder when currency is missing', () => {
    const onUpgrade = vi.fn();
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSubscriptionsManagementPlanCard
          plan={MOCK_SAAS_PLANS[1]!}
          onUpgrade={onUpgrade}
          upgrading={false}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('₹4,999.00')).toBeTruthy();
    expect(screen.getByText(/₹49,990\.00/)).toBeTruthy();
    expect(screen.queryByTestId('admin_subscriptions-admin_subscriptions-plan-card-click')).toBeNull();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSubscriptionsManagementPlanCard
          plan={{ ...MOCK_SAAS_PLANS[2]!, currency: 'USD', monthlyPrice: 9999, annualPrice: 99990 }}
          onUpgrade={onUpgrade}
          upgrading={false}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('$99.99')).toBeTruthy();
    expect(screen.getByTestId('admin_subscriptions-admin_subscriptions-plan-card-click')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSubscriptionsManagementPlanCard
          plan={{ ...MOCK_SAAS_PLANS[0]!, currency: undefined }}
          onUpgrade={onUpgrade}
          upgrading={false}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('—')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSubscriptionsManagementPlanCard
          plan={MOCK_SAAS_PLANS[3]!}
          onUpgrade={onUpgrade}
          upgrading={false}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('Custom')).toBeTruthy();
    expect(screen.getByTestId('admin_subscriptions-admin_subscriptions-plan-card-navigate').getAttribute('href')).toBe('mailto:sales@gymsmart.in');
  });

  it('hides annual comparison when annualPrice is 0 and renders /year for ANNUAL billingCycle (BUG-0105)', () => {
    const onUpgrade = vi.fn();
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSubscriptionsManagementPlanCard
          plan={{ ...MOCK_SAAS_PLANS[0]!, billingCycle: 'monthly', monthlyPrice: 299950, annualPrice: 0 }}
          onUpgrade={onUpgrade}
          upgrading={false}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('/month')).toBeTruthy();
    expect(screen.queryByText(/Custom\/year/)).toBeNull();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSubscriptionsManagementPlanCard
          plan={{ ...MOCK_SAAS_PLANS[3]!, billingCycle: 'annual', monthlyPrice: 11999900, annualPrice: 0 }}
          onUpgrade={onUpgrade}
          upgrading={false}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('₹119,999.00')).toBeTruthy();
    expect(screen.getByText('/year')).toBeTruthy();
    expect(screen.queryByText('/month')).toBeNull();
    expect(screen.queryByText(/save 2 months/)).toBeNull();
  });

  it('renders accessible skeleton plan cards while pending', () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminSubscriptionsManagementPlanCards
          logic={{
            plans: [],
            handleUpgrade: vi.fn(),
            upgrading: false,
            plansStatus: 'pending',
            plansError: null,
            retryPlans: vi.fn(),
          }}
        />
      </NextIntlClientProvider>,
    );
    const region = screen.getByTestId('subscriptions-management-subscriptions-management-plan-cards-status-region');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Loading plans…')).toBeTruthy();
    expect(region.querySelectorAll('.bg-skeleton-base').length).toBeGreaterThanOrEqual(16);
  });
});
