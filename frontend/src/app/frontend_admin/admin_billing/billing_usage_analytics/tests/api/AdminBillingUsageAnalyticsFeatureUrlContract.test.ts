import { describe, expect, it } from 'vitest';
import { ADMIN_USAGE_ROUTES, ADMIN_USAGE_API } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/config/admin_billing_usage_analytics.url_config';

describe('billing_usage_analytics route and API contract', () => {
  it('declares its canonical internal routes', () => {
    expect(ADMIN_USAGE_ROUTES.root).toBe('/frontend_admin/admin_billing/billing_usage_analytics');
    expect(ADMIN_USAGE_ROUTES.subscriptions).toBe('/frontend_admin/admin_billing/billing_subscriptions_overview');
    expect(ADMIN_USAGE_ROUTES.dashboard).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
  });

  it('scopes all API endpoints strictly under the /api/v1/admin/usage prefix', () => {
    for (const endpoint of Object.values(ADMIN_USAGE_API)) {
      expect(endpoint.startsWith('/api/v1/admin/usage')).toBe(true);
    }
  });
});
