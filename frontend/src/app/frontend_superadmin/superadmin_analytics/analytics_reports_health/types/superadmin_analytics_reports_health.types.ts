import { z } from 'zod';

import { TenantHealthScoreSchema } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/schemas/superadmin_analytics_reports_health_contract.schemas';

export type TenantHealthScore = z.infer<typeof TenantHealthScoreSchema>;
export type SuperadminAnalyticsReportsHealthGrade = TenantHealthScore['grade'];
export type SuperadminAnalyticsReportsHealthPaymentStatus = TenantHealthScore['paymentHealth'];
export type SuperadminAnalyticsReportsHealthDateField = 'startDate' | 'endDate';
export type SuperadminAnalyticsReportsHealthDatePreset =
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'LAST_3_MONTHS'
  | 'LAST_6_MONTHS'
  | 'THIS_YEAR'
  | 'CUSTOM';
