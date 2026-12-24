// RESPONSIBILITY: Internal raw PG row types and public Rule 109 wire DTO types for billing-plans-catalog.
// FLOW: Repositories -> RawPlanRow -> Mappers -> PlanWire -> Services/Controllers.

import type { MembershipPlanTier } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/membership-plan.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Public wire DTO exposing Rule 109 explicit `*Minor` + `currency` alongside FE schema aliases. */
export interface PlanWire {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly tier: MembershipPlanTier;
  readonly currency: string;
  readonly durationDays: number;
  readonly price1MonthMinor: number;
  readonly price3MonthMinor: number;
  readonly price6MonthMinor: number;
  readonly price12MonthMinor: number;
  readonly priceCustomMinor?: number;
  readonly joiningFeeMinor: number;
  readonly price1Month: number;
  readonly price3Month: number;
  readonly price6Month: number;
  readonly price12Month: number;
  readonly priceCustom?: number;
  readonly joiningFee: number;
  readonly features: string[];
  readonly isActive: boolean;
  readonly freezeAllowed: boolean;
  readonly ptSessionsIncluded: number;
  readonly taxRateBps: number;
  readonly taxRate: number;
}

/** Paginated list result unwrapped by ResponseInterceptor. */
export interface PlansListResult {
  readonly data: PlanWire[];
  readonly meta: PaginationMeta;
  readonly message: string;
}

/** Raw PostgreSQL row returned from TENANT_DB.membership_plans. */
export interface RawPlanRow {
  readonly id: string;
  readonly gym_id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly duration_days: number;
  readonly price_minor: number;
  readonly currency: string;
  readonly is_active: boolean;
  readonly tier: MembershipPlanTier;
  readonly price_1_month_minor: number;
  readonly price_3_month_minor: number;
  readonly price_6_month_minor: number;
  readonly price_12_month_minor: number;
  readonly price_custom_minor: number | null;
  readonly features: string[] | null;
  readonly freeze_allowed: boolean;
  readonly joining_fee_minor: number;
  readonly pt_sessions_included: number;
  readonly tax_rate_bps: number;
}

/** Input for persisting transactional outbox event + redacted audit log atomically. */
export interface PlanAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
