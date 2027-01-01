// RESPONSIBILITY: Pure mapper converting RawTenantHealthRow -> TenantHealthDomainModel -> TenantHealthScoreWire (Rule 89).
// FLOW: ReadRepository -> Mapper -> exact FE TenantHealthScoreSchema fields with honest zeroes and empty lastLogin.

import {
  computeHealthScore,
  deriveHealthGrade,
  derivePaymentHealth,
  type TenantHealthDomainModel,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-domain/superadmin-analytics-reports-health.domain';

import type {
  RawTenantHealthRow,
  TenantHealthScoreWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-types/superadmin-analytics-reports-health.types';

/** Pure mapper aligning MASTER_DB tenant telemetry rows with FE TenantHealthScoreSchema 1:1. */
export class SuperadminAnalyticsReportsHealthMapper {
  /** Converts raw SQL row into framework-free domain snapshot with deterministic score & grade. */
  static toDomain(row: RawTenantHealthRow): TenantHealthDomainModel {
    const memberCount = Math.max(0, Math.trunc(Number(row.member_count)));
    const overdueInvoices = Math.max(0, Math.trunc(Number(row.overdue_invoices)));
    const supportTickets = Math.max(0, Math.trunc(Number(row.open_tickets)));
    const usedMetrics = Math.max(0, Math.trunc(Number(row.used_metrics)));
    const totalMetrics = Math.max(0, Math.trunc(Number(row.total_metrics)));
    const featureUsage =
      totalMetrics > 0 ? Math.min(100, Math.round((usedMetrics / totalMetrics) * 100)) : 0;

    const paymentHealth = derivePaymentHealth(
      row.access_status,
      row.subscription_state,
      row.sub_status,
      overdueInvoices,
    );
    const score = computeHealthScore(paymentHealth, featureUsage, supportTickets, memberCount);

    return {
      id: row.id,
      gymName: row.gym_name?.trim() || 'Unnamed Gym',
      plan: row.plan_name?.trim() || row.plan_label?.trim() || 'TRIAL',
      score,
      grade: deriveHealthGrade(score),
      memberCount,
      lastLogin: row.last_login_date?.trim() ?? '',
      paymentHealth,
      featureUsage,
      supportTickets,
    };
  }

  /** Serializes domain model to exact TenantHealthScoreSchema wire contract. */
  static toWire(model: TenantHealthDomainModel): TenantHealthScoreWire {
    return {
      id: model.id,
      gymName: model.gymName,
      plan: model.plan,
      score: model.score,
      grade: model.grade,
      memberCount: model.memberCount,
      lastLogin: model.lastLogin,
      paymentHealth: model.paymentHealth,
      featureUsage: model.featureUsage,
      supportTickets: model.supportTickets,
    };
  }
}
