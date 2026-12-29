// RESPONSIBILITY: Read-side service for inquiries list, detail, KPI stats, and plan lookups with scoped caching (Rules 0G, 17, 94, 106).
// FLOW: QueryController -> QueryService -> ReadRepo/RedisCacheService -> Mapper -> wire DTO.

import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  INQUIRY_CACHE_CONFIG,
  INQUIRY_LIMITS,
  INQUIRY_PATTERNS,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';
import {
  isValidInquiryCivilDate,
  resolveInquiryDateBounds,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-domain/manager-inquiries-pipeline.domain';
import {
  InquiryInvalidDateRangeException,
  InquiryInvalidIdException,
  InquiryNotFoundException,
  InquiryQueryFailedException,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-exceptions/manager-inquiries-pipeline.exceptions';
import {
  toInquiryDomain,
  toInquiryStatsWire,
  toInquiryWire,
  toPlanSnapshotWire,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-mappers/manager-inquiries-pipeline.mapper';
import { ManagerInquiriesPipelineReadRepository } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/manager-inquiries-pipeline-read.repository';

import type {
  ManagerInquiriesListQueryDto,
  ManagerInquiriesStatsQueryDto,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-dto/manager-inquiries-pipeline-query.dto';
import type {
  InquiryListServiceResult,
  InquiryPlanOptionWire,
  InquiryPlanSnapshotWire,
  InquiryStatsWire,
  InquiryWire,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-types/manager-inquiries-pipeline.types';

/** Read-only query service strictly scoped to verified JWT `(gymId, branchId)`. */
@Injectable()
export class ManagerInquiriesPipelineQueryService {
  private readonly logger = new Logger(ManagerInquiriesPipelineQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerInquiriesPipelineReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private assertValidBounds(startDate?: string, endDate?: string): void {
    if (startDate && !isValidInquiryCivilDate(startDate)) {
      throw new InquiryInvalidDateRangeException();
    }
    if (endDate && !isValidInquiryCivilDate(endDate)) {
      throw new InquiryInvalidDateRangeException();
    }
    if (startDate && endDate && startDate > endDate) {
      throw new InquiryInvalidDateRangeException();
    }
  }

  /** Lists paginated, filtered, and sorted inquiries with canonical `PaginationMeta`. */
  async findAllInquiries(query: ManagerInquiriesListQueryDto): Promise<InquiryListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? INQUIRY_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? INQUIRY_LIMITS.DEFAULT_LIMIT;

    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const bounds = resolveInquiryDateBounds(query.date ?? query.range, query.startDate, query.endDate, timezone);
      this.assertValidBounds(bounds.startDate, bounds.endDate);

      const { entities, total } = await this.readRepo.findPaginated({
        gymId,
        branchId,
        search: query.search,
        status: query.status,
        startDate: bounds.startDate,
        endDate: bounds.endDate,
        sortKey: query.sortBy ?? 'createdAt',
        sortDir: query.sortOrder ?? 'desc',
        page,
        limit,
        timezone,
      });

      const inquiries = entities.map((entity) => toInquiryWire(toInquiryDomain(entity)));
      return {
        data: { inquiries, total },
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      if (error instanceof InquiryInvalidDateRangeException) throw error;
      this.logger.error(
        `Inquiry list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new InquiryQueryFailedException();
    }
  }

  /** Fetches a single inquiry strictly inside caller `(gymId, branchId)` scope. */
  async findInquiryByIdOrThrow(id: string): Promise<InquiryWire> {
    if (!INQUIRY_PATTERNS.UUID.test(id)) throw new InquiryInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const entity = await this.readRepo.findById(gymId, branchId, id);
      if (!entity) throw new InquiryNotFoundException();
      return toInquiryWire(toInquiryDomain(entity));
    } catch (error) {
      if (error instanceof InquiryNotFoundException) throw error;
      this.logger.error(
        `Inquiry detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new InquiryQueryFailedException();
    }
  }

  /** Returns pipeline KPI counters computed in tenant business_timezone (with short scoped cache). */
  async fetchStats(query: ManagerInquiriesStatsQueryDto): Promise<InquiryStatsWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const range = query.range ?? query.date;

    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const bounds = resolveInquiryDateBounds(range, query.startDate, query.endDate, timezone);
      this.assertValidBounds(bounds.startDate, bounds.endDate);

      const scope = `${gymId}:${branchId}`;
      const verKey = this.redisCache.buildKey(INQUIRY_CACHE_CONFIG.NAMESPACE, scope, 'stats:ver');
      const verCached = await this.redisCache.get<string>(verKey);
      const version = verCached.status === 'HIT' && verCached.value ? verCached.value : 'v0';
      const cacheKey = this.redisCache.buildKey(
        INQUIRY_CACHE_CONFIG.NAMESPACE,
        scope,
        `${INQUIRY_CACHE_CONFIG.STATS_PREFIX}:${version}:${bounds.startDate ?? 'all'}:${bounds.endDate ?? 'all'}`,
      );
      const cached = await this.redisCache.get<InquiryStatsWire>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const raw = await this.readRepo.getStats(gymId, branchId, bounds.startDate, bounds.endDate, timezone);
      const stats = toInquiryStatsWire(raw);
      await this.redisCache.set(cacheKey, stats, INQUIRY_CACHE_CONFIG.TTL_SECONDS);
      return stats;
    } catch (error) {
      if (error instanceof InquiryInvalidDateRangeException) throw error;
      this.logger.error(
        `Inquiry stats failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new InquiryQueryFailedException();
    }
  }

  /** Returns live active membership plan name options scoped to caller `gymId`. */
  async fetchPlans(): Promise<InquiryPlanOptionWire[]> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const cacheKey = this.redisCache.buildKey(INQUIRY_CACHE_CONFIG.NAMESPACE, gymId, INQUIRY_CACHE_CONFIG.PLANS_PREFIX);
      const cached = await this.redisCache.get<InquiryPlanOptionWire[]>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const rows = await this.readRepo.findActivePlans(gymId);
      const options = rows.map((row) => ({ name: row.name }));
      await this.redisCache.set(cacheKey, options, INQUIRY_CACHE_CONFIG.TTL_SECONDS);
      return options;
    } catch (error) {
      this.logger.error(
        `Inquiry plans lookup failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new InquiryQueryFailedException();
    }
  }

  /** Returns live membership plan pricing snapshots in integer minor units (Rule 109). */
  async fetchPlansSnapshot(): Promise<InquiryPlanSnapshotWire[]> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const cacheKey = this.redisCache.buildKey(
        INQUIRY_CACHE_CONFIG.NAMESPACE,
        gymId,
        INQUIRY_CACHE_CONFIG.PLANS_SNAPSHOT_PREFIX,
      );
      const cached = await this.redisCache.get<InquiryPlanSnapshotWire[]>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const rows = await this.readRepo.findActivePlans(gymId);
      const snapshots = rows.map(toPlanSnapshotWire);
      await this.redisCache.set(cacheKey, snapshots, INQUIRY_CACHE_CONFIG.TTL_SECONDS);
      return snapshots;
    } catch (error) {
      this.logger.error(
        `Inquiry plans snapshot failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new InquiryQueryFailedException();
    }
  }
}
