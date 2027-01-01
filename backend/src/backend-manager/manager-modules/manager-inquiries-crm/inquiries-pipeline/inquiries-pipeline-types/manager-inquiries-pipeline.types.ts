// RESPONSIBILITY: Defines internal raw-row, wire-DTO, filter, and audit/event contract types for inquiries-pipeline (Rules 4, 82A, 89).
// FLOW: Repositories -> Domain/Mappers -> Services -> Controllers.

import type { ManagerInquiriesPipelineEventName } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline-events.constants';
import type {
  InquiryDateRangeFilter,
  InquiryPaymentMethod,
  InquirySortDirection,
  InquirySortKey,
  InquiryStatusFilter,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';
import type {
  InquiryFollowUpLogEntry,
  InquiryStatus,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Wire shape of a single inquiry returned to frontend `inquirySchema`. */
export interface InquiryWire {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly email?: string;
  readonly interest: string;
  readonly status: InquiryStatus;
  readonly source?: string;
  readonly notes?: string;
  readonly followUpDate?: string;
  readonly createdAt: string;
  readonly followUpLogs?: InquiryFollowUpLogEntry[];
  readonly convertedMemberId?: string;
}

/** Envelope-friendly paginated list payload matching frontend `{ inquiries, total }` + top-level `meta`. */
export interface InquiryListDataWire {
  readonly inquiries: InquiryWire[];
  readonly total: number;
}

/** Full result returned by QueryService for paginated inquiry list. */
export interface InquiryListServiceResult {
  readonly data: InquiryListDataWire;
  readonly meta: PaginationMeta;
}

/** KPI counters matching frontend `inquiryStatsSchema`. */
export interface InquiryStatsWire {
  readonly total: number;
  readonly new: number;
  readonly followUp: number;
  readonly converted: number;
  readonly lost: number;
}

/** Minimal live membership plan name option for dropdowns. */
export interface InquiryPlanOptionWire {
  readonly name: string;
}

/** Live membership plan pricing snapshot in integer minor units (Rule 109). */
export interface InquiryPlanSnapshotWire {
  readonly id: string;
  readonly name: string;
  readonly price1Month: number;
  readonly price3Month: number;
  readonly price6Month: number;
  readonly price12Month: number;
  readonly priceCustom?: number;
  readonly currency: string;
}

/** Wire data returned after atomic lead-to-member conversion. */
export interface InquiryConvertResultWire {
  readonly memberId: string;
}

/** Wire data returned after soft-deleting an inquiry. */
export interface InquiryDeleteResultWire {
  readonly id: string;
}

/** Normalized date bounds in YYYY-MM-DD (tenant business timezone). */
export interface DateRangeBounds {
  readonly startDate?: string;
  readonly endDate?: string;
}

/** Repository filter contract for paginated inquiry listing. */
export interface InquiryListFilterInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly search?: string;
  readonly status?: InquiryStatusFilter;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly sortKey: InquirySortKey;
  readonly sortDir: InquirySortDirection;
  readonly page: number;
  readonly limit: number;
  readonly timezone?: string;
}

/** Repository filter contract for inquiry KPI stats. */
export interface InquiryStatsFilterInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly range?: InquiryDateRangeFilter;
  readonly startDate?: string;
  readonly endDate?: string;
}

/** Raw SQL row returned by inquiries stats aggregate query. */
export interface RawInquiryStatsRow {
  readonly total: number | string;
  readonly new_count: number | string;
  readonly follow_up_count: number | string;
  readonly converted_count: number | string;
  readonly lost_count: number | string;
}

/** Raw SQL row returned from membership_plans lookup queries (read-only). */
export interface RawMembershipPlanRow {
  readonly id: string;
  readonly name: string;
  readonly price_minor: number | string;
  readonly price_1_month_minor: number | string;
  readonly price_3_month_minor: number | string;
  readonly price_6_month_minor: number | string;
  readonly price_12_month_minor: number | string;
  readonly price_custom_minor: number | string | null;
  readonly currency: string;
}

/** Transactional audit log + outbox event payload contract. */
export interface InquiryAuditEventInput {
  readonly eventName: ManagerInquiriesPipelineEventName;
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

/** Input contract for inserting a newly converted member row (Rule 4). */
export interface ConversionMemberInsertInput {
  readonly gymId: string; readonly branchId: string; readonly memberCode: string;
  readonly fullName: string; readonly email: string | null; readonly phone: string;
  readonly gender: string; readonly joinedDate: string; readonly address: string | null;
  readonly aadhaarEncrypted: string | null; readonly medicalHistory: string | null;
  readonly referralSource: string | null; readonly cachedDueMinor: number;
  readonly cachedPaidMinor: number; readonly currency: string; readonly addedBy: string;
}

/** Input contract for inserting an active subscription row during conversion. */
export interface ConversionSubscriptionInsertInput {
  readonly gymId: string; readonly branchId: string; readonly memberId: string; readonly planId: string;
  readonly totalMinor: number; readonly paidMinor: number; readonly dueMinor: number;
  readonly currency: string; readonly startDate: string; readonly endDate: string;
}

/** Input contract for initial PAID payment + balanced double-entry ledger journal (Rule 119). */
export interface ConversionPaymentLedgerInput {
  readonly gymId: string; readonly branchId: string; readonly memberId: string;
  readonly subscriptionId: string; readonly planId: string; readonly amountMinor: number;
  readonly currency: string; readonly method: InquiryPaymentMethod; readonly notes: string;
}
