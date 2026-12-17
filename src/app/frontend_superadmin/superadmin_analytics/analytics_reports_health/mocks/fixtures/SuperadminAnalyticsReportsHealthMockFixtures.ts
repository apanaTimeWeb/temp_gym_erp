// RESPONSIBILITY: Module-owned MSW/scale fixture data for Tenant Health scores.
import { SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/constants/superadmin_analytics_reports_health.constants';

import type { TenantHealthScore } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/types/superadmin_analytics_reports_health.types';

export const MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH: TenantHealthScore[] = [
  { id: 'th1', gymName: 'Iron Paradise', plan: 'Pro', score: 95, grade: 'A', memberCount: 200, lastLogin: '2026-09-15', paymentHealth: SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES.GOOD, featureUsage: 85, supportTickets: 1 },
  { id: 'th2', gymName: 'Fit Life Studio', plan: 'Basic', score: 65, grade: 'C', memberCount: 50, lastLogin: '2026-09-13', paymentHealth: SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES.AT_RISK, featureUsage: 30, supportTickets: 5 },
  { id: 'th3', gymName: 'CrossFit Box', plan: 'Enterprise', score: 45, grade: 'F', memberCount: 10, lastLogin: '2026-08-15', paymentHealth: SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES.OVERDUE, featureUsage: 10, supportTickets: 12 },
  { id: 'th4', gymName: 'Powerhouse Gym', plan: 'Pro', score: 82, grade: 'B', memberCount: 180, lastLogin: '2026-09-10', paymentHealth: SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES.GOOD, featureUsage: 65, supportTickets: 2 },
  { id: 'th5', gymName: 'Zen Athletics', plan: 'Basic', score: 72, grade: 'C', memberCount: 130, lastLogin: '2026-09-06', paymentHealth: SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES.AT_RISK, featureUsage: 54, supportTickets: 4 },
  { id: 'th6', gymName: 'Urban Strength', plan: 'Enterprise', score: 91, grade: 'A', memberCount: 310, lastLogin: '2026-09-12', paymentHealth: SUPERADMIN_REPORT_PAYMENT_HEALTH_CODES.GOOD, featureUsage: 88, supportTickets: 1 },
];

/** Deterministic module-local load tiers for Tenant Health tables. */
export const createSuperadminAnalyticsReportsHealthScale = (count: number) => {
  const size = Math.max(0, Math.floor(count));
  return {
    health: Array.from({ length: size }, (_, index) => ({
      ...MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH[index % MOCK_SUPERADMIN_ANALYTICS_REPORTS_HEALTH.length]!,
      id: `health-scale-${index + 1}`,
      gymName: `Scale Gym ${index + 1}`,
    })),
  };
};
