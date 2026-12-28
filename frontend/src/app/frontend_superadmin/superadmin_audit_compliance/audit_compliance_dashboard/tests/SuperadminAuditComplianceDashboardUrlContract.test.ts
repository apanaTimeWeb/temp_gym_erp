import { describe, expect, it } from 'vitest';

import {
  SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_API,
  SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/config/superadmin_audit_compliance_dashboard.url_config';

describe('audit_compliance_dashboard URL & API contract (Rule 11)', () => {
  it('owns strictly /api/v1/superadmin/compliance and centralized route destinations', () => {
    expect(SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_API).toEqual({
      BASE: '/api/v1/superadmin/compliance',
    });
    expect(Object.keys(SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_API)).toEqual(['BASE']);
    expect(SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES.MAIN).toBe(
      '/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard',
    );
    expect(SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES.GLOBAL_AUDIT_OVERVIEW).toBe(
      '/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview',
    );
    expect(SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES.GYMS_DIRECTORY).toBe(
      '/frontend_superadmin/superadmin_gyms/gyms_directory',
    );
  });
});
