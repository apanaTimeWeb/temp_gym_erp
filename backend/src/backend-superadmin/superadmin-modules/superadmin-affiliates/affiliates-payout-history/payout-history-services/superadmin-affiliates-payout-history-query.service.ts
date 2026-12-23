// RESPONSIBILITY: Pure CQRS read service coordinating payout history pagination and wire mapping (Rules 12, 94, 122).
// FLOW: QueryController -> QueryService -> ReadRepository -> SuperadminAffiliatesPayoutHistoryMapper -> PaginationMeta.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { SUPERADMIN_PAYOUT_HISTORY_MESSAGES } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-constants/superadmin-affiliates-payout-history.constants';
import { SuperadminAffiliatesPayoutHistoryMapper } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-mappers/superadmin-affiliates-payout-history.mapper';
import { SuperadminAffiliatesPayoutHistoryReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-repositories/superadmin-affiliates-payout-history-read.repository';

import type { SuperadminAffiliatePayoutHistoryQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-dto/superadmin-affiliates-payout-history-query.dto';
import type { PayoutHistoryPaginatedResult } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-types/superadmin-affiliates-payout-history.types';

/** Read-only query service for affiliate payout history audit ledger. */
@Injectable()
export class SuperadminAffiliatesPayoutHistoryQueryService {
  constructor(private readonly readRepo: SuperadminAffiliatesPayoutHistoryReadRepository) {}

  /** Loads filtered, sorted, paginated payout ledger rows aligned to FE wire contract 1:1. */
  async listPayoutHistory(
    query: SuperadminAffiliatePayoutHistoryQueryDto,
  ): Promise<PayoutHistoryPaginatedResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const { rows, total } = await this.readRepo.listPayoutHistory({
      page,
      limit,
      search: query.search && query.search.length > 0 ? query.search : undefined,
      status: query.status ?? 'ALL',
      sortBy: query.sortBy ?? 'paidAt',
      sortOrder: query.sortOrder === 'asc' ? 'ASC' : 'DESC',
    });

    return {
      data: rows.map((row) =>
        SuperadminAffiliatesPayoutHistoryMapper.toWire(
          SuperadminAffiliatesPayoutHistoryMapper.toDomain(row),
        ),
      ),
      meta: buildPaginationMeta(total, page, limit),
      message: SUPERADMIN_PAYOUT_HISTORY_MESSAGES.LOADED,
    };
  }
}
