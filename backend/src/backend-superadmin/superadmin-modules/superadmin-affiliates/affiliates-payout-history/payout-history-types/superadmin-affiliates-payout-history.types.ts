// RESPONSIBILITY: Local TypeScript wire, query, and persistence row types for affiliates-payout-history (Rule 4).
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController (matches AffiliatePayoutRecordSchema 1:1).

import type {
  PayoutSortKey,
  PayoutStatusFilter,
  PayoutWireMethod,
  PayoutWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-constants/superadmin-affiliates-payout-history.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Wire object matching frontend AffiliatePayoutRecordSchema 1:1. */
export interface AffiliatePayoutWireItem {
  readonly id: string;
  readonly affiliateId: string;
  readonly affiliateName: string;
  readonly amount: number;
  readonly currency: string;
  readonly method: PayoutWireMethod;
  readonly referenceId: string;
  readonly status: PayoutWireStatus;
  readonly paidAt: string;
}

/** Raw PostgreSQL row joined read-only with platform_affiliates name. */
export interface RawAffiliatePayoutRow {
  readonly id: string;
  readonly affiliate_id: string;
  readonly affiliate_name: string | null;
  readonly amount_minor: string;
  readonly currency: string;
  readonly method: string;
  readonly reference_code: string | null;
  readonly status: string;
  readonly paid_at: Date | string | null;
  readonly created_at: Date | string;
}

/** Normalized filter input passed to ReadRepository. */
export interface PayoutHistoryListFilter {
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly status: PayoutStatusFilter;
  readonly sortBy: PayoutSortKey;
  readonly sortOrder: 'ASC' | 'DESC';
}

/** Paginated list result returned by QueryService and unwrapped by ResponseInterceptor. */
export interface PayoutHistoryPaginatedResult {
  readonly data: AffiliatePayoutWireItem[];
  readonly meta: PaginationMeta;
  readonly message: string;
}
