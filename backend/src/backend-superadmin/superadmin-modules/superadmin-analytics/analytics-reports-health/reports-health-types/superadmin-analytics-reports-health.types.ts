// RESPONSIBILITY: Declares filter, raw SQL row, and wire response types for analytics-reports-health (Rule 0A.2 #7).
// FLOW: ReadRepository -> RawTenantHealthRow -> Mapper -> TenantHealthScoreWire matching FE TenantHealthScoreSchema 1:1.

import type {
  TenantHealthGrade,
  TenantPaymentHealth,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-constants/superadmin-analytics-reports-health.constants';

/** Calendar-date filter bounds passed to ReadRepository for usage metering scope. */
export interface HealthReportFilter {
  readonly startDate: string;
  readonly endDate: string;
  readonly search?: string;
  readonly plan?: string;
}

/** Raw PostgreSQL row returned by fan-out-free LATERAL tenant health query. */
export interface RawTenantHealthRow {
  readonly id: string;
  readonly gym_name: string | null;
  readonly plan_name: string | null;
  readonly plan_label: string | null;
  readonly access_status: string;
  readonly subscription_state: string;
  readonly sub_status: string | null;
  readonly member_count: number | string;
  readonly last_login_date: string | null;
  readonly overdue_invoices: number | string;
  readonly open_tickets: number | string;
  readonly used_metrics: number | string;
  readonly total_metrics: number | string;
}

/** Wire-format tenant health record matching frontend TenantHealthScoreSchema 1:1. */
export interface TenantHealthScoreWire {
  readonly id: string;
  readonly gymName: string;
  readonly plan: string;
  readonly score: number;
  readonly grade: TenantHealthGrade;
  readonly memberCount: number;
  readonly lastLogin: string;
  readonly paymentHealth: TenantPaymentHealth;
  readonly featureUsage: number;
  readonly supportTickets: number;
}
