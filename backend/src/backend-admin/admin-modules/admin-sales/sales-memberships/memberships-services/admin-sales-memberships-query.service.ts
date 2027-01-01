// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/sales/all-memberships with Redis cache & RAG.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/RAG.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SALES_MEMBERSHIPS_CACHE,
  SALES_MEMBERSHIPS_DEFAULTS,
  SALES_MEMBERSHIPS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-constants/admin-sales-memberships.constants';
import {
  buildSalesMembershipsWindow,
  escapeIlikePattern,
  normalizeBranchFilter,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-domain/admin-sales-memberships.domain';
import {
  SalesMembershipsBranchNotFoundException,
  SalesMembershipsInvalidRangeException,
  SalesMembershipsQueryFailedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-exceptions/admin-sales-memberships.exceptions';
import { formatSalesMembershipsAsRag } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-mappers/admin-sales-memberships-rag.mapper';
import { mapSalesMemberships } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-mappers/admin-sales-memberships.mapper';
import { AdminSalesMembershipsReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-repositories/admin-sales-memberships-read.repository';

import type { SalesMembershipsQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-dto/admin-sales-memberships.dto';
import type {
  SalesMembershipsFilter,
  SalesMembershipsResult,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-types/admin-sales-memberships.types';

/** Read-only service returning paginated, expiry-classified, PII-masked sales memberships. */
@Injectable()
export class AdminSalesMembershipsQueryService {
  private readonly logger = new Logger(AdminSalesMembershipsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminSalesMembershipsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchAllMemberships(query: SalesMembershipsQueryDto): Promise<SalesMembershipsResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? SALES_MEMBERSHIPS_DEFAULTS.DEFAULT_PAGE;
    const limit = query.limit ?? SALES_MEMBERSHIPS_DEFAULTS.DEFAULT_LIMIT;
    const filter: SalesMembershipsFilter = query.membershipFilter ?? 'all';
    const branchId = normalizeBranchFilter(query.branchId);
    const ilikeSearch = escapeIlikePattern(query.search);

    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const window = buildSalesMembershipsWindow(query, timezone);
      if (branchId) {
        const exists = await this.readRepo.existsBranch(gymId, branchId);
        if (!exists) throw new SalesMembershipsBranchNotFoundException();
      }
      const searchHash = query.search?.trim()
        ? createHash('sha256').update(query.search.trim().toLowerCase()).digest('hex').slice(0, 16)
        : 'all';
      const cacheKey = this.redisCache.buildKey(
        SALES_MEMBERSHIPS_CACHE.NAMESPACE,
        gymId,
        `${branchId ?? 'ALL'}:${filter}:${window.range}:${window.startDate}:${window.endDate}:p${page}:l${limit}:${searchHash}`,
      );
      const cached = await this.redisCache.get<SalesMembershipsResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const { rows, total } = await this.readRepo.fetchMembershipsPage({
          gymId,
          window,
          filter,
          branchId,
          ilikeSearch,
          page,
          limit,
        });
        payload = {
          success: true,
          message: SALES_MEMBERSHIPS_MESSAGES.LIST_OK,
          data: mapSalesMemberships(rows, total, page, limit),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, SALES_MEMBERSHIPS_CACHE.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatSalesMembershipsAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof SalesMembershipsInvalidRangeException || error instanceof SalesMembershipsBranchNotFoundException) {
        throw error;
      }
      this.logger.error(
        `Sales memberships query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new SalesMembershipsQueryFailedException();
    }
  }
}
