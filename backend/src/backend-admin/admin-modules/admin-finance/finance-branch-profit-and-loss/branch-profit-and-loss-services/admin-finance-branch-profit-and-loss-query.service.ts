// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/finance/branch-pnl with tenant-scoped Redis cache and local RAG projection.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/Filter/Sort/RAG.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  BRANCH_PNL_CACHE_CONFIG,
  BRANCH_PNL_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-constants/admin-finance-branch-profit-and-loss.constants';
import {
  resolveBranchPnlWindow,
  sortBranchPnlRecords,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-domain/admin-finance-branch-profit-and-loss.domain';
import { BranchPnlQueryFailedException } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-exceptions/admin-finance-branch-profit-and-loss.exceptions';
import { formatBranchPnlAsRag } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-mappers/admin-finance-branch-profit-and-loss-rag.mapper';
import { mapBranchPnlRecord } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-mappers/admin-finance-branch-profit-and-loss.mapper';
import { AdminFinanceBranchProfitAndLossReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-repositories/admin-finance-branch-profit-and-loss-read.repository';

import type { BranchPnlQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-dto/admin-finance-branch-profit-and-loss.dto';
import type {
  BranchPnlListResult,
  BranchPnlRecordView,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-types/admin-finance-branch-profit-and-loss.types';

/** Read-only service returning Rule 118 P&L parity metrics per branch. */
@Injectable()
export class AdminFinanceBranchProfitAndLossQueryService {
  private readonly logger = new Logger(AdminFinanceBranchProfitAndLossQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminFinanceBranchProfitAndLossReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchBranchPnl(query: BranchPnlQueryDto): Promise<BranchPnlListResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const period = query.period ?? 'THIS_MONTH';
    const status = query.status ?? 'ALL';
    const sortKey = query.sortKey ?? 'netProfit';
    const sortDir = query.sortDir ?? 'desc';

    try {
      const cacheKey = this.redisCache.buildKey(BRANCH_PNL_CACHE_CONFIG.NAMESPACE, gymId, `period:${period}`);
      const cached = await this.redisCache.get<BranchPnlRecordView[]>(cacheKey);
      let baseRows = cached.status === 'HIT' ? cached.value : null;

      if (!baseRows) {
        const timezone = await this.readRepo.getTenantTimezone(gymId);
        const window = resolveBranchPnlWindow(period, timezone);
        const rawRows = await this.readRepo.fetchBranchPnlRows(gymId, window);
        baseRows = rawRows.map(mapBranchPnlRecord);
        await this.redisCache.set(cacheKey, baseRows, BRANCH_PNL_CACHE_CONFIG.TTL_SECONDS);
      }

      const filtered = status === 'ALL' ? baseRows : baseRows.filter((row) => row.status === status);
      const sorted = sortBranchPnlRecords(filtered, sortKey, sortDir);

      if (query.format === 'rag') return formatBranchPnlAsRag(sorted);
      return {
        success: true,
        message: BRANCH_PNL_MESSAGES.LIST_OK,
        data: sorted,
        requestId,
      };
    } catch (error) {
      this.logger.error(`Branch P&L failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new BranchPnlQueryFailedException();
    }
  }
}
