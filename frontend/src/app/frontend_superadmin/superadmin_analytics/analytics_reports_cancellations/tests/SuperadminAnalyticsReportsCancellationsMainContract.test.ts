import { describe, expect, it } from 'vitest';

import {
  SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API,
  SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/config/superadmin_analytics_reports_cancellations.url_config';

describe('analytics_reports_cancellations strict 1:1 backend contract', () => {
  it('owns only /api/v1/superadmin/reports/cancellations and excludes sibling endpoints', () => {
    expect(SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API).toEqual({
      CANCELLATIONS: '/api/v1/superadmin/reports/cancellations',
    });
    expect(SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API).not.toHaveProperty('BASE');
    expect(SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API).not.toHaveProperty('EXPORT');
  });

  it('exposes canonical module and cross-link routes', () => {
    expect(SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES).toEqual({
      MAIN: '/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations',
      REPORTS_CENTER: '/frontend_superadmin/superadmin_analytics/analytics_reports_center',
      GYMS_DIRECTORY: '/frontend_superadmin/superadmin_gyms/gyms_directory',
      BILLING_PLANS: '/frontend_superadmin/superadmin_billing/billing_plans_management',
    });
  });
});
