import { describe, expect, it } from 'vitest';
import * as urlConfigModule from '@/app/frontend_admin/admin_sales/sales_store_sales/config/admin_sales_store_sales.url_config';
import {
  ADMIN_SALES_STORE_SALES_API,
  ADMIN_SALES_STORE_SALES_ROUTES,
} from '@/app/frontend_admin/admin_sales/sales_store_sales/config/admin_sales_store_sales.url_config';

describe('sales_store_sales route and API contract', () => {
  it('declares its canonical internal route and strictly owns two exports', () => {
    expect(ADMIN_SALES_STORE_SALES_ROUTES.root).toBe('/frontend_admin/admin_sales/sales_store_sales');
    expect(Object.keys(urlConfigModule).sort()).toEqual([
      'ADMIN_SALES_STORE_SALES_API',
      'ADMIN_SALES_STORE_SALES_ROUTES',
    ]);
  });

  it('exposes only the backend endpoint(s) owned by this leaf', () => {
    expect(ADMIN_SALES_STORE_SALES_API.storeOrders).toBe('/api/v1/admin/sales/store-orders');
    expect(ADMIN_SALES_STORE_SALES_API.storeSummary).toBe('/api/v1/admin/sales/store-summary');
    expect(Object.keys(ADMIN_SALES_STORE_SALES_API).sort()).toEqual(['storeOrders', 'storeSummary']);
  });
});
