import { describe, expect, it } from 'vitest';
import * as urlConfigModule from '@/app/frontend_admin/admin_sales/sales_pending_payments/config/admin_sales_pending_payments.url_config';
import {
  ADMIN_SALES_PENDING_PAYMENTS_API,
  ADMIN_SALES_PENDING_PAYMENTS_ROUTES,
} from '@/app/frontend_admin/admin_sales/sales_pending_payments/config/admin_sales_pending_payments.url_config';

describe('sales_pending_payments route and API contract', () => {
  it('declares its canonical internal route and strictly owns two exports', () => {
    expect(ADMIN_SALES_PENDING_PAYMENTS_ROUTES.root).toBe('/frontend_admin/admin_sales/sales_pending_payments');
    expect(Object.keys(urlConfigModule).sort()).toEqual([
      'ADMIN_SALES_PENDING_PAYMENTS_API',
      'ADMIN_SALES_PENDING_PAYMENTS_ROUTES',
    ]);
  });

  it('exposes only the backend endpoint(s) owned by this leaf', () => {
    expect(ADMIN_SALES_PENDING_PAYMENTS_API.pendingPayments).toBe('/api/v1/admin/sales/pending-payments');
    expect(Object.keys(ADMIN_SALES_PENDING_PAYMENTS_API).sort()).toEqual(['pendingPayments']);
  });
});
