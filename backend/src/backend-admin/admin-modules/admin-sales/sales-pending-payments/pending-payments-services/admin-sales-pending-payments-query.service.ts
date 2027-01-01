// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/sales/pending-payments with Redis cache & RAG.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/RAG.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SALES_PENDING_CACHE,
  SALES_PENDING_DEFAULTS,
  SALES_PENDING_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-constants/admin-sales-pending-payments.constants';
import {
  buildSalesPendingWindow,
  escapeIlikePattern,
  normalizeBranchFilter,
} from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-domain/admin-sales-pending-payments.domain';
import {
  SalesPendingBranchNotFoundException,
  SalesPendingInvalidRangeException,
  SalesPendingQueryFailedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-exceptions/admin-sales-pending-payments.exceptions';
import { formatSalesPendingAsRag } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-mappers/admin-sales-pending-payments-rag.mapper';
import { mapSalesPendingPayments } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-mappers/admin-sales-pending-payments.mapper';
import { AdminSalesPendingPaymentsReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-repositories/admin-sales-pending-payments-read.repository';

import type { SalesPendingQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-dto/admin-sales-pending-payments.dto';
import type { SalesPendingResult } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-types/admin-sales-pending-payments.types';

/** Read-only service returning paginated, PII-masked pending dues and overdue days. */
@Injectable()
export class AdminSalesPendingPaymentsQueryService {
  private readonly logger = new Logger(AdminSalesPendingPaymentsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminSalesPendingPaymentsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchPendingPayments(query: SalesPendingQueryDto): Promise<SalesPendingResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? SALES_PENDING_DEFAULTS.DEFAULT_PAGE;
    const limit = query.limit ?? SALES_PENDING_DEFAULTS.DEFAULT_LIMIT;
    const branchId = normalizeBranchFilter(query.branchId);
    const ilikeSearch = escapeIlikePattern(query.search);

    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const window = buildSalesPendingWindow(query, timezone);
      if (branchId) {
        const exists = await this.readRepo.existsBranch(gymId, branchId);
        if (!exists) throw new SalesPendingBranchNotFoundException();
      }
      const searchHash = query.search?.trim()
        ? createHash('sha256').update(query.search.trim().toLowerCase()).digest('hex').slice(0, 16)
        : '';
      const cacheKey = this.redisCache.buildKey(
        SALES_PENDING_CACHE.NAMESPACE,
        gymId,
        `${branchId ?? 'ALL'}:${window.range}:${window.startDate}:${window.endDate}:p${page}:l${limit}:${searchHash}`,
      );
      const cached = await this.redisCache.get<SalesPendingResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const { rows, total } = await this.readRepo.fetchPendingPage({
          gymId,
          window,
          branchId,
          ilikeSearch,
          page,
          limit,
        });
        payload = {
          success: true,
          message: SALES_PENDING_MESSAGES.LIST_OK,
          data: mapSalesPendingPayments(rows, total, page, limit),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, SALES_PENDING_CACHE.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatSalesPendingAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof SalesPendingInvalidRangeException || error instanceof SalesPendingBranchNotFoundException) {
        throw error;
      }
      this.logger.error(
        `Sales pending payments query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new SalesPendingQueryFailedException();
    }
  }
}
