import { describe, expect, it } from 'vitest';
import {
  ADMIN_SALES_OVERVIEW_API,
  ADMIN_SALES_OVERVIEW_ROUTES,
} from '@/app/frontend_admin/admin_sales/sales_overview/config/admin_sales_overview.url_config';

describe('sales_overview route and API contract', () => {
  it('declares its canonical internal route', () => {
    expect(ADMIN_SALES_OVERVIEW_ROUTES.root).toBe('/frontend_admin/admin_sales/sales_overview');
    expect(ADMIN_SALES_OVERVIEW_ROUTES.dashboard).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
  });
  it('exposes only the backend endpoint(s) owned by this leaf', () => {
    expect(ADMIN_SALES_OVERVIEW_API.overview).toBe('/api/v1/admin/sales/overview');
    expect(ADMIN_SALES_OVERVIEW_API.referralSources).toBe('/api/v1/admin/sales/referral-sources');
    expect(Object.keys(ADMIN_SALES_OVERVIEW_API).sort()).toEqual(['overview', 'referralSources'].sort());
  });
});
