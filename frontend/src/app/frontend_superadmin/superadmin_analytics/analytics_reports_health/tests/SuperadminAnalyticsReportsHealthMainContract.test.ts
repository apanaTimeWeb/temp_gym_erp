import { describe, expect, it } from 'vitest';

import {
  SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API,
  SUPERADMIN_ANALYTICS_REPORTS_HEALTH_ROUTES,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/config/superadmin_analytics_reports_health.url_config';

describe('analytics_reports_health 1:1 backend & route contract (Rule 11)', () => {
  it('owns strictly its /api/v1/superadmin/reports/health endpoint with zero sibling endpoints', () => {
    expect(SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API).toEqual({
      REPORT: '/api/v1/superadmin/reports/health',
    });
    expect(Object.keys(SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API)).toEqual(['REPORT']);
    expect(SUPERADMIN_ANALYTICS_REPORTS_HEALTH_ROUTES.MAIN).toBe(
      '/frontend_superadmin/superadmin_analytics/analytics_reports_health',
    );
    expect(SUPERADMIN_ANALYTICS_REPORTS_HEALTH_ROUTES.REPORTS_CENTER).toBe(
      '/frontend_superadmin/superadmin_analytics/analytics_reports_center',
    );
  });
});
