import { describe, expect, it } from 'vitest';
import {
  ADMIN_SALES_MEMBERSHIP_REPORT_API,
  ADMIN_SALES_MEMBERSHIP_REPORT_ROUTES,
} from '@/app/frontend_admin/admin_sales/sales_membership_report/config/admin_sales_membership_report.url_config';

describe('sales_membership_report route and API contract', () => {
  it('declares its canonical internal route', () => {
    expect(ADMIN_SALES_MEMBERSHIP_REPORT_ROUTES.root).toBe('/frontend_admin/admin_sales/sales_membership_report');
  });
  it('declares only the verified membership-report endpoint for this leaf', () => {
    expect(ADMIN_SALES_MEMBERSHIP_REPORT_API.membershipReport).toBe('/api/v1/admin/sales/membership-report');
    expect(Object.keys(ADMIN_SALES_MEMBERSHIP_REPORT_API)).toEqual(['membershipReport']);
  });
});
