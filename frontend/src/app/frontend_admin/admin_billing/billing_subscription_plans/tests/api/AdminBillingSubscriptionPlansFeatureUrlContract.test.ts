import { describe, expect, it } from 'vitest';
import { ADMIN_SUBSCRIPTIONS_ROUTES, ADMIN_SUBSCRIPTIONS_API } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/config/admin_billing_subscription_plans.url_config';

describe('subscriptions_plans route and API contract', () => {
  it('declares its canonical internal routes', () => {
    expect(ADMIN_SUBSCRIPTIONS_ROUTES.root).toBe('/frontend_admin/admin_billing/billing_subscription_plans');
    expect(ADMIN_SUBSCRIPTIONS_ROUTES.overview).toBe('/frontend_admin/admin_billing/billing_subscriptions_overview');
    expect(ADMIN_SUBSCRIPTIONS_ROUTES.dashboard).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
    expect(ADMIN_SUBSCRIPTIONS_ROUTES.salesEmail).toBe('mailto:sales@gymsmart.in');
  });

  it('scopes all API endpoints strictly under the /api/v1/admin/subscriptions/ prefix', () => {
    for (const endpoint of Object.values(ADMIN_SUBSCRIPTIONS_API)) {
      expect(endpoint.startsWith('/api/v1/admin/subscriptions/')).toBe(true);
    }
  });
});
