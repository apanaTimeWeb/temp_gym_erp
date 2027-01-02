// RESPONSIBILITY: Central TypeScript contracts for wire payloads, repository filters, raw SQL rows, and audit/event inputs.
// FLOW: Shared strictly within manager-membership-plans/membership-lifecycle (zero sibling imports).

import type {
  MembershipPlanTier,
  PlanStatusFilter,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Canonical JSON wire shape matching frontend planSchema 1:1 (integer minor units). */
export interface PlanWire {
  readonly id: string;
  readonly name: string;
  readonly tier: string;
  readonly price1Month: number;
  readonly price3Month: number;
  readonly price6Month: number;
  readonly price12Month: number;
  readonly priceCustom?: number;
  readonly joiningFee?: number;
  readonly taxRate?: number;
  readonly ptSessionsIncluded?: number;
  readonly freezeAllowed: boolean;
  readonly features: string[];
  readonly isActive: boolean;
  readonly currency: string;
}

/** List payload matching frontend `{ plans, total }`. */
export interface PlanListDataWire {
  readonly plans: PlanWire[];
  readonly total: number;
}

/** Controller result unwrapped by ResponseInterceptor into ApiSuccess<PlanListDataWire> + meta. */
export interface PlanListServiceResult {
  readonly data: PlanListDataWire;
  readonly meta: PaginationMeta;
}

/** Delete confirmation wire payload. */
export interface PlanDeleteResultWire {
  readonly id: string;
}

/** Change request confirmation wire payload matching frontend schema 1:1. */
export interface ChangeRequestResultWire {
  readonly requestId: string;
  readonly status: 'PENDING';
}

/** Member option row matching frontend managerPlansMemberOptionSchema 1:1. */
export interface MembershipMemberOptionWire {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly status: string;
  readonly planName: string;
  readonly planId: string;
  readonly expiryDate: string;
  readonly subscriptionStatus?: string;
  readonly freezeFrom?: string | null;
  readonly freezeUntil?: string | null;
}

/** Active sibling branch option for membership branch transfers. */
export interface MembershipTransferBranchWire {
  readonly id: string;
  readonly name: string;
}

/** Membership overview payload matching frontend schema 1:1. */
export interface MembershipOverviewWire {
  readonly memberOptions: MembershipMemberOptionWire[];
  readonly renewalCandidates: MembershipMemberOptionWire[];
  readonly transferBranchOptions?: MembershipTransferBranchWire[];
}

/** Scoped repository filter input for paginated plan queries. */
export interface PlanListFilterInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly search?: string;
  readonly tier?: MembershipPlanTier;
  readonly status?: PlanStatusFilter;
  readonly sortKey: string;
  readonly sortDir: 'asc' | 'desc';
  readonly page: number;
  readonly limit: number;
}

/** Raw SQL row shape for TENANT_DB.membership_plans. */
export interface RawMembershipPlanRow {
  readonly id: string;
  readonly name: string;
  readonly tier: string;
  readonly price_minor: number;
  readonly price_1_month_minor: number;
  readonly price_3_month_minor: number;
  readonly price_6_month_minor: number;
  readonly price_12_month_minor: number;
  readonly price_custom_minor: number | null;
  readonly joining_fee_minor: number;
  readonly tax_rate_bps: number;
  readonly pt_sessions_included: number;
  readonly freeze_allowed: boolean;
  readonly features: unknown;
  readonly is_active: boolean;
  readonly currency: string;
  readonly duration_days: number;
}

/** Raw SQL row shape for membership overview join query. */
export interface RawMemberOverviewRow {
  readonly id: string;
  readonly full_name: string;
  readonly phone: string;
  readonly member_status: string;
  readonly plan_id: string | null;
  readonly plan_name: string | null;
  readonly end_date: string | null;
  readonly subscription_status?: string | null;
  readonly freeze_from?: string | null;
  readonly freeze_until?: string | null;
}

/** Input contract for transactional events_outbox + redacted audit_logs writes. */
export interface MembershipAuditEventInput {
  readonly eventName: string;
  readonly entityType: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
