// RESPONSIBILITY: Pure framework-free domain model and deterministic scoring helpers for tenant health (Rule 89).
// FLOW: Mapper computes honest payment standing, featureUsage, score (0-100), and grade (A-F).

import {
  HEALTH_GRADE_THRESHOLDS,
  HEALTH_SCORE_WEIGHTS,
  type TenantHealthGrade,
  type TenantPaymentHealth,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-constants/superadmin-analytics-reports-health.constants';

/** Pure tenant health score domain snapshot isolating scoring rules from ORM/Express. */
export interface TenantHealthDomainModel {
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

/** Maps exact MASTER_DB status axes and overdue invoice counts to payment health enum. */
export function derivePaymentHealth(
  accessStatus: string,
  subscriptionState: string,
  subStatus: string | null,
  overdueInvoices: number,
): TenantPaymentHealth {
  if (
    overdueInvoices > 0 ||
    subStatus === 'PAST_DUE' ||
    subStatus === 'EXPIRED' ||
    subscriptionState === 'EXPIRED'
  ) {
    return 'OVERDUE';
  }
  if (
    accessStatus === 'INACTIVE' ||
    subStatus === 'TRIAL' ||
    subStatus === 'CANCELLED' ||
    subscriptionState === 'TRIAL' ||
    subscriptionState === 'CANCELLED'
  ) {
    return 'AT_RISK';
  }
  return 'GOOD';
}

/** Computes transparent weighted tenant health score clamped to integer [0, 100]. */
export function computeHealthScore(
  paymentHealth: TenantPaymentHealth,
  featureUsage: number,
  openTickets: number,
  memberCount: number,
): number {
  const paymentPts =
    paymentHealth === 'GOOD'
      ? HEALTH_SCORE_WEIGHTS.PAYMENT_GOOD
      : paymentHealth === 'AT_RISK'
        ? HEALTH_SCORE_WEIGHTS.PAYMENT_AT_RISK
        : HEALTH_SCORE_WEIGHTS.PAYMENT_OVERDUE;
  const usagePts = Math.round(featureUsage * HEALTH_SCORE_WEIGHTS.USAGE_MAX_RATIO);
  const ticketPts = Math.max(
    0,
    HEALTH_SCORE_WEIGHTS.TICKET_MAX_PTS - openTickets * HEALTH_SCORE_WEIGHTS.TICKET_PENALTY_EACH,
  );
  const memberRatio =
    Math.min(memberCount, HEALTH_SCORE_WEIGHTS.MEMBER_TARGET_COUNT) /
    HEALTH_SCORE_WEIGHTS.MEMBER_TARGET_COUNT;
  const memberPts = Math.min(
    HEALTH_SCORE_WEIGHTS.MEMBER_MAX_PTS,
    Math.round(memberRatio * HEALTH_SCORE_WEIGHTS.MEMBER_MAX_PTS),
  );
  return Math.max(0, Math.min(100, paymentPts + usagePts + ticketPts + memberPts));
}

/** Maps numeric health score [0, 100] to canonical letter grade A-F. */
export function deriveHealthGrade(score: number): TenantHealthGrade {
  if (score >= HEALTH_GRADE_THRESHOLDS.A) return 'A';
  if (score >= HEALTH_GRADE_THRESHOLDS.B) return 'B';
  if (score >= HEALTH_GRADE_THRESHOLDS.C) return 'C';
  if (score >= HEALTH_GRADE_THRESHOLDS.D) return 'D';
  return 'F';
}
