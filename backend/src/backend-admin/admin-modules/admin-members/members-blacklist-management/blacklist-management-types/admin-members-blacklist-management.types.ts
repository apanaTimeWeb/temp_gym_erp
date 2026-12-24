// RESPONSIBILITY: Internal raw PG row types and public wire contracts for members-blacklist-management (Rules 0G, 82A, 95).
// FLOW: Repositories -> Raw*Row -> Mappers -> *Wire -> Services/Controllers.

import type {
  BlacklistHistoryRecord,
  BlacklistScope,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-repositories/member-blacklist-entry.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Public wire DTO matching BlacklistedMember Zod contract (masked phone/email on list views). */
export interface BlacklistedMemberWire {
  readonly id: string;
  readonly memberId: string;
  readonly memberCode: string;
  readonly memberName: string;
  readonly memberPhone: string;
  readonly memberEmail: string;
  readonly reason: string;
  readonly blacklistedBy: string;
  readonly blacklistedAt: string;
  readonly scope: BlacklistScope;
  readonly assignedGyms: string[];
  readonly assignedGymNames: string[];
  readonly isActive: boolean;
  readonly liftedAt: string | null;
  readonly history: BlacklistHistoryRecord[];
}

/** Public KPI payload matching BlacklistKPIData. */
export interface BlacklistKpiWire {
  readonly totalBlacklisted: number;
  readonly globalBans: number;
  readonly gymSpecificBans: number;
  readonly addedThisMonth: number;
}

/** Paginated response shape unwrapped by ResponseInterceptor. */
export interface BlacklistListResult {
  readonly data: BlacklistedMemberWire[];
  readonly meta: PaginationMeta;
  readonly message: string;
}

/** Raw PostgreSQL row joined read-only with members & branches. */
export interface RawBlacklistRow {
  readonly id: string;
  readonly gym_id: string;
  readonly branch_id: string;
  readonly member_id: string;
  readonly member_code: string;
  readonly member_name: string;
  readonly member_phone: string;
  readonly member_email: string | null;
  readonly reason: string;
  readonly blacklisted_by_user_id: string | null;
  readonly blacklisted_by_label: string | null;
  readonly scope: BlacklistScope;
  readonly assigned_branch_ids: string[] | null;
  readonly assigned_branch_names: string[] | null;
  readonly is_active: boolean;
  readonly lifted_at: Date | string | null;
  readonly created_at: Date | string;
  readonly history: BlacklistHistoryRecord[] | null;
}

/** Raw aggregate row for blacklist KPI counters. */
export interface RawBlacklistKpiRow {
  readonly total_blacklisted: string | number;
  readonly global_bans: string | number;
  readonly gym_specific_bans: string | number;
  readonly added_this_month: string | number;
}

/** Verified read-only member reference row scoped to caller gymId. */
export interface RawMemberRefRow {
  readonly id: string;
  readonly branch_id: string;
  readonly full_name: string;
}

/** Verified read-only branch reference row scoped to caller gymId. */
export interface RawBranchRefRow {
  readonly id: string;
  readonly name: string;
}

/** Input for persisting transactional outbox event + redacted audit log atomically. */
export interface BlacklistAuditEventInput {
  readonly eventName: string;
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
