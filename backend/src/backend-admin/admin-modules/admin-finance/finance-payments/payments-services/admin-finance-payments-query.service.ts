// RESPONSIBILITY: Fail-closed query service for payments list & member payment history with SHA-256 search cache keys (Rules 0G, 35, 106).
// FLOW: QueryController -> QueryService -> TenantContext + RedisCache + ReadRepo -> masked PaymentWire list.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PAYMENTS_CACHE_CONFIG,
  PAYMENTS_LIMITS,
  PAYMENTS_MESSAGES,
  PAYMENTS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants';
import {
  PaymentsBranchNotFoundException,
  PaymentsInvalidIdException,
  PaymentsMemberNotFoundException,
  PaymentsQueryFailedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions';
import { mapPaymentRowToWire } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments.mapper';
import { AdminFinancePaymentsReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-read.repository';

import type {
  AdminMemberPaymentsQueryDto,
  AdminPaymentsListQueryDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments-query.dto';
import type { PaymentsListResult } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types';

/** Read-only query service strictly scoped to verified JWT `gymId`. */
@Injectable()
export class AdminFinancePaymentsQueryService {
  private readonly logger = new Logger(AdminFinancePaymentsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminFinancePaymentsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private hashSearch(raw: string | undefined): string {
    return raw ? createHash('sha256').update(raw).digest('hex').slice(0, 16) : '';
  }

  private handleError(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof PaymentsInvalidIdException ||
      error instanceof PaymentsBranchNotFoundException ||
      error instanceof PaymentsMemberNotFoundException
    ) {
      throw error;
    }
    this.logger.error(
      `Payments ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new PaymentsQueryFailedException();
  }

  private async getCacheVersion(gymId: string): Promise<string> {
    const key = this.redisCache.buildKey(PAYMENTS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const hit = await this.redisCache.get<string>(key);
    return hit.status === CACHE_HEADER_VALUES.HIT && hit.value ? hit.value : 'v1';
  }

  /** Lists paginated payments with real plan/refund metadata and masked member PII. */
  async fetchPayments(query: AdminPaymentsListQueryDto): Promise<PaymentsListResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const rawBranch = query.branchId?.trim();
    const branchId = rawBranch && rawBranch.toUpperCase() !== PAYMENTS_LIMITS.ALL_SENTINEL ? rawBranch : undefined;
    if (branchId && !PAYMENTS_PATTERNS.UUID.test(branchId)) throw new PaymentsInvalidIdException();

    const page = query.page ?? PAYMENTS_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? PAYMENTS_LIMITS.DEFAULT_LIMIT;
    const sortKey = query.sortKey ?? 'paidAt';
    const sortDir = query.sortDir ?? 'desc';
    const ver = await this.getCacheVersion(gymId);
    const cacheKey = this.redisCache.buildKey(
      PAYMENTS_CACHE_CONFIG.NAMESPACE,
      gymId,
      `list:${ver}:${page}:${limit}:${branchId ?? 'ALL'}:${query.method ?? ''}:${query.status ?? ''}:${sortKey}:${sortDir}:${this.hashSearch(query.search)}`,
    );

    try {
      if (branchId && !(await this.readRepo.existsActiveBranch(gymId, branchId))) {
        throw new PaymentsBranchNotFoundException();
      }
      const cached = await this.redisCache.get<PaymentsListResult>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) return cached.value;

      const { rows, total } = await this.readRepo.findPaginated({
        gymId, branchId, search: query.search, method: query.method, status: query.status,
        sortKey, sortDir, page, limit,
      });
      const result: PaymentsListResult = {
        data: { payments: rows.map(mapPaymentRowToWire), total },
        meta: buildPaginationMeta(total, page, limit),
        message: PAYMENTS_MESSAGES.LIST_LOADED,
      };
      await this.redisCache.set(cacheKey, result, PAYMENTS_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.handleError(error, 'list', gymId, requestId);
    }
  }

  /** Lists paginated payments strictly for one member owned by caller `gymId`. */
  async fetchPaymentsByMember(
    memberId: string,
    query: AdminMemberPaymentsQueryDto,
  ): Promise<PaymentsListResult> {
    if (!PAYMENTS_PATTERNS.UUID.test(memberId)) throw new PaymentsInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? PAYMENTS_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? PAYMENTS_LIMITS.DEFAULT_LIMIT;
    const sortKey = query.sortKey ?? 'paidAt';
    const sortDir = query.sortDir ?? 'desc';

    try {
      if (!(await this.readRepo.existsActiveMember(gymId, memberId))) {
        throw new PaymentsMemberNotFoundException();
      }
      const { rows, total } = await this.readRepo.findPaginated({
        gymId, memberId, sortKey, sortDir, page, limit,
      });
      return {
        data: { payments: rows.map(mapPaymentRowToWire), total },
        meta: buildPaginationMeta(total, page, limit),
        message: PAYMENTS_MESSAGES.MEMBER_PAYMENTS_LOADED,
      };
    } catch (error) {
      this.handleError(error, 'byMember', gymId, requestId);
    }
  }
}
