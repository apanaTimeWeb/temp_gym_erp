import { describe, expect, it } from 'vitest';
import {
  ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API,
  ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_ROUTES,
} from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/config/admin_sales_membership_growth_report.url_config';

describe('sales_membership_growth_report route and API ownership contract', () => {
  it('keeps the dashboard fallback within its own canonical URL contract', () => {
    expect(ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_ROUTES.dashboard).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
  });
  it('declares the canonical route under its owning business domain', () => {
    expect(ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_ROUTES.root).toBe('/frontend_admin/admin_sales/sales_membership_growth_report');
  });
  it('exposes only its own report read, branch-reference, and export routes', () => {
    expect(ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API.membership).toBe('/api/v1/admin/reports/members');
    expect(ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API.branchReference).toBe('/api/v1/admin/reports/members/branch-references');
    expect(ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API.export).toBe('/api/v1/admin/data-export/requests');
    expect(Object.keys(ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API).filter((key) => ['revenue', 'attendance', 'membership', 'payroll', 'pnl'].includes(key))).toEqual(['membership']);
  });
});
