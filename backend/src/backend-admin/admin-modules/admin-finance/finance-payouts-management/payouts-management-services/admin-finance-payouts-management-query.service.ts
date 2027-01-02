// RESPONSIBILITY: Fail-closed query service for payouts list, detail, real P&L statement, and KPIs with scoped caching (Rules 0G, 106, 109, 118).
// FLOW: QueryController -> QueryService -> TenantContext + RedisCache + Read/Pnl Repos -> canonical wire responses.

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PAYOUTS_CACHE_CONFIG,
  PAYOUTS_LIMITS,
  PAYOUTS_MESSAGES,
  PAYOUTS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';
import {
  buildPnlEntry,
  computePayoutsKpis,
  sortPnlEntries,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-domain/admin-finance-payouts-management.domain';
import {
  PayoutsBranchNotFoundException,
  PayoutsInvalidIdException,
  PayoutsInvalidMonthException,
  PayoutsQueryFailedException,
  PayoutsRecordNotFoundException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-exceptions/admin-finance-payouts-management.exceptions';
import { mapPayoutRowToWire } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-mappers/admin-finance-payouts-management.mapper';
import { AdminFinancePayoutsManagementPnlReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-repositories/admin-finance-payouts-management-pnl-read.repository';
import { AdminFinancePayoutsManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-repositories/admin-finance-payouts-management-read.repository';

import type {
  AdminPayoutsKpisQueryDto,
  AdminPayoutsListQueryDto,
  AdminPayoutsPnlQueryDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-dto/admin-finance-payouts-management-query.dto';
import type {
  PayoutDetailResult,
  PayoutsKpiResult,
  PayoutsListResult,
  PayoutsPnlResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-types/admin-finance-payouts-management.types';

/** Read-only query service strictly scoped to verified JWT `gymId` (`query.gymId` is branch alias only). */
@Injectable()
export class AdminFinancePayoutsManagementQueryService {
  private readonly logger = new Logger(AdminFinancePayoutsManagementQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminFinancePayoutsManagementReadRepository,
    private readonly pnlRepo: AdminFinancePayoutsManagementPnlReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private normalizeFilters(branchRaw?: string, aliasRaw?: string, monthRaw?: string): { branchId?: string; month?: string } {
    const rawBr = (branchRaw ?? aliasRaw)?.trim();
    const branchId = rawBr && rawBr.toUpperCase() !== PAYOUTS_LIMITS.ALL_SENTINEL ? rawBr : undefined;
    if (branchId && !PAYOUTS_PATTERNS.UUID.test(branchId)) throw new PayoutsInvalidIdException();

    const rawMonth = monthRaw?.trim();
    const month = rawMonth && rawMonth.toUpperCase() !== PAYOUTS_LIMITS.ALL_SENTINEL ? rawMonth : undefined;
    if (month && !PAYOUTS_PATTERNS.PERIOD_MONTH.test(month)) throw new PayoutsInvalidMonthException();
    return { branchId, month };
  }

  private handleError(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof PayoutsInvalidIdException ||
      error instanceof PayoutsInvalidMonthException ||
      error instanceof PayoutsBranchNotFoundException ||
      error instanceof PayoutsRecordNotFoundException
    ) {
      throw error;
    }
    this.logger.error(
      `Payouts ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new PayoutsQueryFailedException();
  }

  private async getCacheVersion(gymId: string): Promise<string> {
    const key = this.redisCache.buildKey(PAYOUTS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const hit = await this.redisCache.get<string>(key);
    return hit.status === CACHE_HEADER_VALUES.HIT && hit.value ? hit.value : 'v1';
  }

  async fetchPayouts(query: AdminPayoutsListQueryDto): Promise<PayoutsListResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const { branchId, month } = this.normalizeFilters(query.branchId, query.gymId, query.month);
    const page = query.page ?? PAYOUTS_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? PAYOUTS_LIMITS.DEFAULT_LIMIT;
    const sortKey = query.sortKey ?? 'month';
    const sortDir = query.sortDir ?? 'desc';
    const ver = await this.getCacheVersion(gymId);
    const key = this.redisCache.buildKey(
      PAYOUTS_CACHE_CONFIG.NAMESPACE, gymId, `list:${ver}:${page}:${limit}:${branchId ?? 'ALL'}:${month ?? 'ALL'}:${query.status ?? ''}:${sortKey}:${sortDir}`,
    );

    try {
      if (branchId && !(await this.readRepo.existsActiveBranch(gymId, branchId))) throw new PayoutsBranchNotFoundException();
      const cached = await this.redisCache.get<PayoutsListResult>(key);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;
      const { rows, total } = await this.readRepo.findPaginated({ gymId, branchId, month, status: query.status, sortKey, sortDir, page, limit });
      const result: PayoutsListResult = { data: rows.map(mapPayoutRowToWire), meta: buildPaginationMeta(total, page, limit), message: PAYOUTS_MESSAGES.LIST_LOADED };
      await this.redisCache.set(key, result, PAYOUTS_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.handleError(error, 'list', gymId, requestId);
    }
  }

  async fetchPayoutById(id: string): Promise<PayoutDetailResult> {
    if (!PAYOUTS_PATTERNS.UUID.test(id)) throw new PayoutsInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const row = await this.readRepo.findById(gymId, id);
      if (!row) throw new PayoutsRecordNotFoundException();
      return { data: mapPayoutRowToWire(row), message: PAYOUTS_MESSAGES.DETAIL_LOADED };
    } catch (error) {
      this.handleError(error, 'detail', gymId, requestId);
    }
  }

  async fetchPnL(query: AdminPayoutsPnlQueryDto): Promise<PayoutsPnlResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const { branchId, month } = this.normalizeFilters(query.branchId, query.gymId, query.month);
    const sortKey = query.sortKey ?? 'netProfit';
    const sortDir = query.sortDir ?? 'desc';
    const key = this.redisCache.buildKey(PAYOUTS_CACHE_CONFIG.NAMESPACE, gymId, `pnl:${branchId ?? 'ALL'}:${month ?? 'ALL'}:${sortKey}:${sortDir}`);

    try {
      if (branchId && !(await this.readRepo.existsActiveBranch(gymId, branchId))) throw new PayoutsBranchNotFoundException();
      const cached = await this.redisCache.get<PayoutsPnlResult>(key);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;
      const rows = await this.pnlRepo.fetchBranchMonthlyPnl(gymId, branchId, month);
      const result: PayoutsPnlResult = { data: sortPnlEntries(rows.map(buildPnlEntry), sortKey, sortDir), message: PAYOUTS_MESSAGES.PNL_LOADED };
      await this.redisCache.set(key, result, PAYOUTS_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.handleError(error, 'pnl', gymId, requestId);
    }
  }

  async fetchKpis(query: AdminPayoutsKpisQueryDto): Promise<PayoutsKpiResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const { branchId, month } = this.normalizeFilters(query.branchId, query.gymId, query.month);
    const ver = await this.getCacheVersion(gymId);
    const key = this.redisCache.buildKey(PAYOUTS_CACHE_CONFIG.NAMESPACE, gymId, `kpis:${ver}:${branchId ?? 'ALL'}:${month ?? 'ALL'}`);

    try {
      if (branchId && !(await this.readRepo.existsActiveBranch(gymId, branchId))) throw new PayoutsBranchNotFoundException();
      const cached = await this.redisCache.get<PayoutsKpiResult>(key);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;
      const rows = await this.readRepo.aggregateKpis(gymId, branchId, month);
      const result: PayoutsKpiResult = { data: computePayoutsKpis(rows, PAYOUTS_LIMITS.DEFAULT_CURRENCY), message: PAYOUTS_MESSAGES.KPIS_LOADED };
      await this.redisCache.set(key, result, PAYOUTS_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.handleError(error, 'kpis', gymId, requestId);
    }
  }
}
