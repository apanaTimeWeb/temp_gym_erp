import { describe, expect, it } from 'vitest';

import { SUPERADMIN_ANALYTICS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/api/superadmin_analytics_dashboard.query_keys';
import {
  SUPERADMIN_ANALYTICS_DASHBOARD_API,
  SUPERADMIN_ANALYTICS_DASHBOARD_ROUTES,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/config/superadmin_analytics_dashboard.url_config';

describe('analytics_dashboard strict 1:1 contract', () => {
  it('owns strictly /api/v1/superadmin/analytics endpoint and canonical route', () => {
    expect(SUPERADMIN_ANALYTICS_DASHBOARD_API).toEqual({
      BASE: '/api/v1/superadmin/analytics',
    });
    expect(SUPERADMIN_ANALYTICS_DASHBOARD_ROUTES).toEqual({
      MAIN: '/frontend_superadmin/superadmin_analytics/analytics_dashboard',
    });
  });

  it('excludes unrelated report keys from analytics_dashboard query keys', () => {
    expect(SUPERADMIN_ANALYTICS_QUERY_KEYS).not.toHaveProperty('retentionInsights');
    expect(SUPERADMIN_ANALYTICS_QUERY_KEYS.byRange('this_month', '', '')).toEqual([
      'superadmin_analytics',
      'analytics',
      'this_month',
      '',
      '',
    ]);
  });
});
