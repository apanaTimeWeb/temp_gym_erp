// RESPONSIBILITY: Fail-closed query service for GET /api/v1/admin/hr/payrolls with versioned SHA-256 search cache keys (Rules 0G, 35, 106).
// FLOW: QueryController -> QueryService -> TenantContext + RedisCache + ReadRepo -> PayrollsListResult.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PAYROLL_CACHE_CONFIG,
  PAYROLL_LIMITS,
  PAYROLL_MESSAGES,
  PAYROLL_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';
import {
  PayrollBranchNotFoundException,
  PayrollInvalidIdException,
  PayrollInvalidMonthException,
  PayrollQueryFailedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-exceptions/admin-finance-payroll-management.exceptions';
import { mapPayrollRowToWire } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-mappers/admin-finance-payroll-management.mapper';
import { AdminFinancePayrollManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/admin-finance-payroll-management-read.repository';

import type { AdminPayrollsListQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-dto/admin-finance-payroll-management-query.dto';
import type { PayrollsListResult } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-types/admin-finance-payroll-management.types';

/** Read-only query service strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminFinancePayrollManagementQueryService {
  private readonly logger = new Logger(AdminFinancePayrollManagementQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminFinancePayrollManagementReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private hashSearch(raw: string | undefined): string {
    return raw ? createHash('sha256').update(raw).digest('hex').slice(0, 16) : '';
  }

  /** Lists paginated payroll runs joined with staff name/role inside caller `gymId`. */
  async fetchPayrolls(query: AdminPayrollsListQueryDto): Promise<PayrollsListResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const rawBr = query.branchId?.trim();
    const branchId = rawBr && rawBr.toUpperCase() !== PAYROLL_LIMITS.ALL_SENTINEL ? rawBr : undefined;
    if (branchId && !PAYROLL_PATTERNS.UUID.test(branchId)) throw new PayrollInvalidIdException();

    const rawMonth = query.month?.trim();
    const month = rawMonth && rawMonth.toUpperCase() !== PAYROLL_LIMITS.ALL_SENTINEL ? rawMonth : undefined;
    if (month && !PAYROLL_PATTERNS.PERIOD_MONTH.test(month)) throw new PayrollInvalidMonthException();

    const page = query.page ?? PAYROLL_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? PAYROLL_LIMITS.DEFAULT_LIMIT;
    const sortKey = query.sortKey ?? 'month';
    const sortDir = query.sortDir ?? 'desc';

    try {
      const verKey = this.redisCache.buildKey(PAYROLL_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
      const verEntry = await this.redisCache.get<string>(verKey);
      const ver = verEntry.status === CACHE_HEADER_VALUES.HIT && verEntry.value ? verEntry.value : 'v0';
      const key = this.redisCache.buildKey(
        PAYROLL_CACHE_CONFIG.NAMESPACE, gymId,
        `list:${ver}:${page}:${limit}:${branchId ?? 'ALL'}:${month ?? 'ALL'}:${query.status ?? ''}:${sortKey}:${sortDir}:${this.hashSearch(query.search)}`,
      );
      const cached = await this.redisCache.get<PayrollsListResult>(key);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      if (branchId && !(await this.readRepo.existsActiveBranch(gymId, branchId))) {
        throw new PayrollBranchNotFoundException();
      }
      const { rows, total } = await this.readRepo.findPaginated({
        gymId, branchId, month, status: query.status, search: query.search, sortKey, sortDir, page, limit,
      });
      const result: PayrollsListResult = {
        data: { payrolls: rows.map(mapPayrollRowToWire), total },
        meta: buildPaginationMeta(total, page, limit),
        message: PAYROLL_MESSAGES.LIST_LOADED,
      };
      await this.redisCache.set(key, result, PAYROLL_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      if (
        error instanceof PayrollInvalidIdException ||
        error instanceof PayrollInvalidMonthException ||
        error instanceof PayrollBranchNotFoundException
      ) {
        throw error;
      }
      this.logger.error(
        `Payrolls list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new PayrollQueryFailedException();
    }
  }
}
