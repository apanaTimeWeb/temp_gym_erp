// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/reports/members{,/branch-references} with Redis cache & RAG.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/RAG.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  MEM_GROWTH_CACHE_CONFIG,
  MEM_GROWTH_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-constants/admin-sales-membership-growth-report.constants';
import {
  buildMemGrowthDateWindow,
  normalizeBranchFilter,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-domain/admin-sales-membership-growth-report.domain';
import {
  MemGrowthBranchNotFoundException,
  MemGrowthInvalidRangeException,
  MemGrowthQueryFailedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-exceptions/admin-sales-membership-growth-report.exceptions';
import { formatMemGrowthAsRag } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-mappers/admin-sales-membership-growth-report-rag.mapper';
import { mapMembershipGrowthRows } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-mappers/admin-sales-membership-growth-report.mapper';
import { AdminSalesMembershipGrowthReportReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-repositories/admin-sales-membership-growth-report-read.repository';

import type { MemGrowthReportQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-dto/admin-sales-membership-growth-report.dto';
import type {
  MemGrowthBranchRefsResult,
  MemGrowthReportResult,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-types/admin-sales-membership-growth-report.types';

/** Read-only service returning membership growth per branch and local branch references. */
@Injectable()
export class AdminSalesMembershipGrowthReportQueryService {
  private readonly logger = new Logger(AdminSalesMembershipGrowthReportQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminSalesMembershipGrowthReportReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchMembershipReport(query: MemGrowthReportQueryDto): Promise<MemGrowthReportResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const branchId = normalizeBranchFilter(query.branchId);
    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const window = buildMemGrowthDateWindow(query.from, query.to, timezone);
      if (branchId) {
        const exists = await this.readRepo.existsBranch(gymId, branchId);
        if (!exists) throw new MemGrowthBranchNotFoundException();
      }
      const cacheKey = this.redisCache.buildKey(
        MEM_GROWTH_CACHE_CONFIG.NAMESPACE,
        gymId,
        `${branchId ?? 'ALL'}:${query.from}:${query.to}`,
      );
      const cached = await this.redisCache.get<MemGrowthReportResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const raw = await this.readRepo.fetchGrowthByBranch(gymId, window, branchId);
        payload = {
          success: true,
          message: MEM_GROWTH_MESSAGES.REPORT_OK,
          data: { membershipGrowth: mapMembershipGrowthRows(raw) },
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, MEM_GROWTH_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatMemGrowthAsRag(payload.data.membershipGrowth);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof MemGrowthInvalidRangeException || error instanceof MemGrowthBranchNotFoundException) {
        throw error;
      }
      this.logger.error(`Membership growth report failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new MemGrowthQueryFailedException();
    }
  }

  async listBranchReferences(): Promise<MemGrowthBranchRefsResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const items = await this.readRepo.listBranchReferences(gymId);
      return { success: true, message: MEM_GROWTH_MESSAGES.BRANCHES_OK, data: { items }, requestId };
    } catch (error) {
      this.logger.error(`Membership growth branch refs failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new MemGrowthQueryFailedException();
    }
  }
}
