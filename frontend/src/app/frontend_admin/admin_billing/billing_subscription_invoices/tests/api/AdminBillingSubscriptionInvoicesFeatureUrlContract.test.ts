import { describe, expect, it } from 'vitest';
import { ADMIN_SUBSCRIPTIONS_ROUTES, ADMIN_SUBSCRIPTIONS_API } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/config/admin_billing_subscription_invoices.url_config';

describe('billing_subscription_invoices route and API contract', () => {
  it('declares its canonical internal routes and 1:1 backend endpoints', () => {
    expect(ADMIN_SUBSCRIPTIONS_ROUTES.root).toBe('/frontend_admin/admin_billing/billing_subscription_invoices');
    expect(ADMIN_SUBSCRIPTIONS_ROUTES.plans).toBe('/frontend_admin/admin_billing/billing_subscription_plans');
    expect(ADMIN_SUBSCRIPTIONS_API.invoices).toBe('/api/v1/admin/subscriptions/fetchInvoices');
  });
});
