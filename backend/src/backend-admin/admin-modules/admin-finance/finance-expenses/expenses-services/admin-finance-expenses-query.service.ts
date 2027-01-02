// RESPONSIBILITY: Fail-closed query service for expenses list with SHA-256 search cache keys and mixed-currency BIGINT totals (Rules 0G, 106, 109, 118).
// FLOW: QueryController -> QueryService -> TenantContext + RedisCache + ReadRepo -> ExpensesListResult.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  EXPENSES_CACHE_CONFIG,
  EXPENSES_LIMITS,
  EXPENSES_MESSAGES,
  EXPENSES_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-constants/admin-finance-expenses.constants';
import { computeExpenseTotals } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-domain/admin-finance-expenses.domain';
import {
  ExpensesBranchNotFoundException,
  ExpensesInvalidIdException,
  ExpensesQueryFailedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-exceptions/admin-finance-expenses.exceptions';
import { mapExpenseRowToWire } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-mappers/admin-finance-expenses.mapper';
import { AdminFinanceExpensesReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-repositories/admin-finance-expenses-read.repository';

import type { AdminExpensesListQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-dto/admin-finance-expenses-query.dto';
import type { ExpensesListResult } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-types/admin-finance-expenses.types';

/** Read-only query service strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminFinanceExpensesQueryService {
  private readonly logger = new Logger(AdminFinanceExpensesQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminFinanceExpensesReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private hashSearch(raw: string | undefined): string {
    return raw ? createHash('sha256').update(raw).digest('hex').slice(0, 16) : '';
  }

  private handleError(error: unknown, gymId: string, requestId: string): never {
    if (error instanceof ExpensesInvalidIdException || error instanceof ExpensesBranchNotFoundException) {
      throw error;
    }
    this.logger.error(
      `Expenses list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new ExpensesQueryFailedException();
  }

  private async getCacheVersion(gymId: string): Promise<string> {
    const key = this.redisCache.buildKey(EXPENSES_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const hit = await this.redisCache.get<string>(key);
    return hit.status === CACHE_HEADER_VALUES.HIT && hit.value ? hit.value : 'v1';
  }

  /** Lists paginated expenses with branch names, sanitized receipt URLs, and per-currency BIGINT totals. */
  async fetchExpenses(query: AdminExpensesListQueryDto): Promise<ExpensesListResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const rawBranch = query.branchId?.trim();
    const branchId = rawBranch && rawBranch.toUpperCase() !== EXPENSES_LIMITS.ALL_SENTINEL ? rawBranch : undefined;
    if (branchId && !EXPENSES_PATTERNS.UUID.test(branchId)) throw new ExpensesInvalidIdException();

    const page = query.page ?? EXPENSES_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? EXPENSES_LIMITS.DEFAULT_LIMIT;
    const sortKey = query.sortKey ?? 'date';
    const sortDir = query.sortDir ?? 'desc';
    const ver = await this.getCacheVersion(gymId);
    const cacheKey = this.redisCache.buildKey(
      EXPENSES_CACHE_CONFIG.NAMESPACE,
      gymId,
      `list:${ver}:${page}:${limit}:${branchId ?? 'ALL'}:${query.category ?? ''}:${query.status ?? ''}:${sortKey}:${sortDir}:${this.hashSearch(query.search)}`,
    );

    try {
      if (branchId && !(await this.readRepo.existsActiveBranch(gymId, branchId))) {
        throw new ExpensesBranchNotFoundException();
      }
      const cached = await this.redisCache.get<ExpensesListResult>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      const { rows, total, currencyTotals } = await this.readRepo.findPaginated({
        gymId, branchId, category: query.category, status: query.status, search: query.search,
        sortKey, sortDir, page, limit,
      });
      const totals = computeExpenseTotals(currencyTotals, EXPENSES_LIMITS.DEFAULT_CURRENCY);
      const result: ExpensesListResult = {
        data: { expenses: rows.map(mapExpenseRowToWire), total, ...totals },
        meta: buildPaginationMeta(total, page, limit),
        message: EXPENSES_MESSAGES.LIST_LOADED,
      };
      await this.redisCache.set(cacheKey, result, EXPENSES_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.handleError(error, gymId, requestId);
    }
  }
}
