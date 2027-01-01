import { describe, expect, it } from 'vitest';
import { ADMIN_SALES_MEMBERSHIPS_API, ADMIN_SALES_MEMBERSHIPS_ROUTES } from '@/app/frontend_admin/admin_sales/sales_memberships/config/admin_sales_memberships.url_config';

describe('sales_memberships route and API contract', () => {
  it('declares its canonical internal route', () => expect(ADMIN_SALES_MEMBERSHIPS_ROUTES.root).toBe('/frontend_admin/admin_sales/sales_memberships'));
  it('exposes only the backend endpoint(s) owned by this leaf', () => {
    expect(ADMIN_SALES_MEMBERSHIPS_API.allMemberships).toBe('/api/v1/admin/sales/all-memberships');
    expect(Object.keys(ADMIN_SALES_MEMBERSHIPS_API).sort()).toEqual(['allMemberships'].sort());
  });
});
