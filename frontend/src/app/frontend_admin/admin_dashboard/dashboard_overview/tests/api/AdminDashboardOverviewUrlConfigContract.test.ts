// RESPONSIBILITY: Verifies Rule 11 strict route & API endpoint contract for dashboard_overview.
// DATA FLOW: url_config constants -> contract test assertions.

import { describe, expect, it } from 'vitest';
import {
  ADMIN_DASHBOARD_API,
  ADMIN_DASHBOARD_ROUTES,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';

describe('AdminDashboardOverview Rule 11 URL contract', () => {
  it('exports strict ROUTES and /api/v1/admin/dashboard API contract', () => {
    expect(ADMIN_DASHBOARD_ROUTES.root).toBe('/frontend_admin/admin_dashboard/dashboard_overview');
    expect(ADMIN_DASHBOARD_ROUTES.auditLogs).toBe('/frontend_admin/admin_security/security_audit_logs_explorer');
    expect(ADMIN_DASHBOARD_ROUTES.members).toBe('/frontend_admin/admin_members/members_directory');
    expect(ADMIN_DASHBOARD_ROUTES.gymBranchDirectory('North')).toBe('/frontend_admin/admin_gyms/gyms_branches_directory?search=North');
    expect(ADMIN_DASHBOARD_API.stats).toBe('/api/v1/admin/dashboard/fetchDashboardStats');
  });
});
