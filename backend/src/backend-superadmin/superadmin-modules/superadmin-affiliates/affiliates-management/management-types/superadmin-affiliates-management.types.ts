// RESPONSIBILITY: Local TypeScript wire, query, and persistence interfaces for affiliates-management (Rule 4).
// FLOW: Repositories -> Mappers -> Orchestrator -> Controllers (matches AffiliateRecordSchema 1:1).

import type {
  AffiliateSortKey,
  AffiliateStatusFilter,
  AffiliateWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Wire object matching frontend AffiliateRecordSchema 1:1 (zero raw bank plaintext or hashes). */
export interface AffiliateWireItem {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone?: string;
  readonly referralCode: string;
  readonly totalReferred: number;
  readonly commissionEarned: number;
  readonly currency: string;
  readonly commissionRate?: number;
  readonly pendingPayout?: number;
  readonly bankDetails?: string;
  readonly status: AffiliateWireStatus;
  readonly joinedAt: string;
  readonly referralCount?: number;
  readonly conversionRate?: number;
}

/** Raw PostgreSQL row shape for platform_affiliates queries. */
export interface RawPlatformAffiliateRow {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly currency: string;
  readonly commission_bps: number;
  readonly total_referred: number;
  readonly referral_count: number;
  readonly commission_earned_minor: string;
  readonly pending_payout_minor: string;
  readonly payout_details_encrypted: string | null;
  readonly status: string;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

/** Normalized filter input passed to ReadRepository. */
export interface AffiliateListFilter {
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly status: AffiliateStatusFilter;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly sortBy: AffiliateSortKey;
  readonly sortOrder: 'ASC' | 'DESC';
}

/** Paginated list result returned by Orchestrator. */
export interface AffiliatePaginatedResult {
  readonly data: AffiliateWireItem[];
  readonly meta: PaginationMeta;
}

/** Command outcome exposing replay status for controllers. */
export interface AffiliateCommandResult<T> {
  readonly replayed: boolean;
  readonly statusCode: number;
  readonly body: { success: true; message: string; data: T; requestId: string };
}
