// RESPONSIBILITY: Declares internal raw PostgreSQL row types and public wire contracts for members-directory (Rules 0G, 82A, 109).
// FLOW: Repositories -> Raw*Row -> Mappers -> *Wire -> Services/Controllers.

import type { MemberStatus } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/member.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Emergency contact sub-object returned only on detail views. */
export interface MemberEmergencyContactWire {
  readonly name: string;
  readonly phone: string;
}

/** Public masked member projection matching AdminMember Zod contract + Rule 109 minor-unit metadata. */
export interface AdminMemberWire {
  readonly id: string;
  readonly memberCode: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly branchId: string;
  readonly branchName: string;
  readonly planName: string;
  readonly status: MemberStatus;
  readonly joinDate: string;
  readonly expiryDate: string;
  readonly pendingAmountMinor: number;
  readonly pendingAmount: number;
  readonly currency: string;
  readonly gender: string;
  readonly referralSource?: string;
  readonly photo?: string;
  readonly lastCheckIn?: string;
  readonly totalVisits?: number;
  readonly dateOfBirth?: string;
  readonly address?: string;
  readonly bloodGroup?: string;
  readonly aadhaar?: string;
  readonly assignedTrainerName?: string;
  readonly isPT?: boolean;
  readonly medicalHistory?: string;
  readonly emergencyContact?: MemberEmergencyContactWire;
  readonly isBlacklisted?: boolean;
  readonly blacklistReason?: string;
}

/** Public summary KPI projection matching AdminMembersSummary + Rule 109 ISO-4217 currency. */
export interface AdminMembersSummaryWire {
  readonly totalMembers: number;
  readonly activeMembers: number;
  readonly expiredMembers: number;
  readonly pendingMembers: number;
  readonly expiringThisWeek: number;
  readonly expiringThisMonth: number;
  readonly totalOutstandingMinor: number;
  readonly totalOutstanding: number;
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
  readonly newThisMonth: number;
}

/** Paginated controller result consumed by ResponseInterceptor for ApiSuccess<AdminMemberWire[]>. */
export interface AdminMembersListResult {
  readonly data: AdminMemberWire[];
  readonly meta: PaginationMeta;
  readonly message: string;
}

/** Single raw PostgreSQL row returned by member list/detail lateral read-only queries. */
export interface RawMemberRow {
  readonly id: string;
  readonly member_code: string;
  readonly full_name: string;
  readonly email: string | null;
  readonly phone: string;
  readonly branch_id: string;
  readonly branch_name: string;
  readonly plan_name: string | null;
  readonly status: MemberStatus;
  readonly join_date: Date | string | null;
  readonly created_at: Date | string;
  readonly expiry_date: Date | string | null;
  readonly cached_due_minor: string | number;
  readonly currency: string;
  readonly gender: string | null;
  readonly referral_source: string | null;
  readonly photo_url: string | null;
  readonly last_check_in: Date | string | null;
  readonly total_visits: string | number | null;
  readonly date_of_birth: Date | string | null;
  readonly address: string | null;
  readonly blood_group: string | null;
  readonly aadhaar_encrypted: string | null;
  readonly assigned_trainer_name: string | null;
  readonly is_pt: boolean | null;
  readonly medical_history: string | null;
  readonly emergency_contact_name: string | null;
  readonly emergency_contact_phone: string | null;
  readonly is_blacklisted: boolean | null;
  readonly blacklist_reason: string | null;
}

/** Compact raw PostgreSQL row for CSV export (zero sensitive PII or financial columns). */
export interface RawMemberExportRow {
  readonly id: string;
  readonly full_name: string;
  readonly branch_name: string;
  readonly plan_name: string | null;
  readonly status: MemberStatus;
  readonly join_date: Date | string | null;
  readonly created_at: Date | string;
  readonly expiry_date: Date | string | null;
}

/** Raw PostgreSQL aggregate row returned by the members summary query. */
export interface RawMembersSummaryRow {
  readonly total_members: string | number;
  readonly active_members: string | number;
  readonly expired_members: string | number;
  readonly pending_members: string | number;
  readonly expiring_this_week: string | number;
  readonly expiring_this_month: string | number;
  readonly total_outstanding_minor: string | number;
  readonly distinct_currencies: string | number;
  readonly primary_currency: string | null;
  readonly new_this_month: string | number;
}

/** Civil date window computed in tenant business_timezone. */
export interface TenantDateBounds {
  readonly today: string;
  readonly weekEnd: string;
  readonly monthStart: string;
  readonly monthEnd: string;
  readonly nextMonthStart: string;
  readonly nextMonthEnd: string;
}

/** Export audit summary payload (strictly redacted; zero PII). */
export interface MemberExportAuditInput {
  readonly gymId: string;
  readonly branchId: string | null;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly rowCount: number;
  readonly filterSummary: Record<string, string | null>;
}
