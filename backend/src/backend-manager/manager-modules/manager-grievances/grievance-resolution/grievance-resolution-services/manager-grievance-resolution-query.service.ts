// RESPONSIBILITY: Read-side service for grievance queue list, detail, and KPI stats with scoped caching (Rules 0G, 71, 94, 106).
// FLOW: QueryController -> QueryService -> ReadRepo/RedisCacheService -> Mapper -> wire DTO.

import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  GRIEVANCE_CACHE_CONFIG,
  GRIEVANCE_LIMITS,
  GRIEVANCE_PATTERNS,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-constants/manager-grievance-resolution.constants';
import {
  isValidGrievanceCivilDate,
  resolveGrievanceDateBounds,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-domain/manager-grievance-resolution.domain';
import {
  GrievanceInvalidDateRangeException,
  GrievanceInvalidIdException,
  GrievanceNotFoundException,
  GrievanceQueryFailedException,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-exceptions/manager-grievance-resolution.exceptions';
import {
  toGrievanceDomain,
  toGrievanceStatsWire,
  toGrievanceWire,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-mappers/manager-grievance-resolution.mapper';
import { ManagerGrievanceResolutionReadRepository } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/manager-grievance-resolution-read.repository';

import type {
  ManagerGrievanceListQueryDto,
  ManagerGrievanceStatsQueryDto,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-dto/manager-grievance-resolution-query.dto';
import type {
  GrievanceListServiceResult,
  GrievanceStatsWire,
  GrievanceTicketWire,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-types/manager-grievance-resolution.types';

/** Read-only query service strictly scoped to verified JWT (gymId, branchId). */
@Injectable()
export class ManagerGrievanceResolutionQueryService {
  private readonly logger = new Logger(ManagerGrievanceResolutionQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerGrievanceResolutionReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private assertValidBounds(startDate?: string, endDate?: string): void {
    if (startDate && !isValidGrievanceCivilDate(startDate)) {
      throw new GrievanceInvalidDateRangeException();
    }
    if (endDate && !isValidGrievanceCivilDate(endDate)) {
      throw new GrievanceInvalidDateRangeException();
    }
    if (startDate && endDate && startDate > endDate) {
      throw new GrievanceInvalidDateRangeException();
    }
  }

  /** Lists paginated, filtered, and sorted grievance tickets returning canonical GrievanceTicket[] + PaginationMeta. */
  async findAllGrievances(query: ManagerGrievanceListQueryDto): Promise<GrievanceListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? GRIEVANCE_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? GRIEVANCE_LIMITS.DEFAULT_LIMIT;

    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const bounds = resolveGrievanceDateBounds(query.date, query.startDate, query.endDate, timezone);
      this.assertValidBounds(bounds.startDate, bounds.endDate);

      const { entities, total } = await this.readRepo.findPaginated({
        gymId,
        branchId,
        search: query.search,
        status: query.status,
        category: query.category,
        startDate: bounds.startDate,
        endDate: bounds.endDate,
        sortKey: query.sortBy ?? 'loggedAt',
        sortDir: query.sortOrder ?? 'desc',
        page,
        limit,
        timezone,
      });

      return {
        data: entities.map((entity) => toGrievanceWire(toGrievanceDomain(entity))),
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      if (error instanceof GrievanceInvalidDateRangeException) throw error;
      this.logger.error(
        `Grievance list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new GrievanceQueryFailedException();
    }
  }

  /** Fetches a single grievance ticket strictly inside caller (gymId, branchId) scope. */
  async findGrievanceByIdOrThrow(id: string): Promise<GrievanceTicketWire> {
    if (!GRIEVANCE_PATTERNS.UUID.test(id)) throw new GrievanceInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const entity = await this.readRepo.findById(gymId, branchId, id);
      if (!entity) throw new GrievanceNotFoundException();
      return toGrievanceWire(toGrievanceDomain(entity));
    } catch (error) {
      if (error instanceof GrievanceNotFoundException) throw error;
      this.logger.error(
        `Grievance detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new GrievanceQueryFailedException();
    }
  }

  /** Returns queue KPI counters computed in tenant business_timezone with versioned Redis cache. */
  async fetchStats(query: ManagerGrievanceStatsQueryDto): Promise<GrievanceStatsWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const bounds = resolveGrievanceDateBounds(query.date, query.startDate, query.endDate, timezone);
      this.assertValidBounds(bounds.startDate, bounds.endDate);

      const scope = `${gymId}:${branchId}`;
      const verKey = this.redisCache.buildKey(
        GRIEVANCE_CACHE_CONFIG.NAMESPACE,
        scope,
        GRIEVANCE_CACHE_CONFIG.STATS_VERSION_KEY,
      );
      const verCached = await this.redisCache.get<string>(verKey);
      const version = verCached.status === 'HIT' && verCached.value ? verCached.value : 'v0';
      const cacheKey = this.redisCache.buildKey(
        GRIEVANCE_CACHE_CONFIG.NAMESPACE,
        scope,
        `${GRIEVANCE_CACHE_CONFIG.STATS_PREFIX}:${version}:${bounds.startDate ?? 'all'}:${bounds.endDate ?? 'all'}`,
      );
      const cached = await this.redisCache.get<GrievanceStatsWire>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const raw = await this.readRepo.getStats(gymId, branchId, bounds.startDate, bounds.endDate, timezone);
      const stats = toGrievanceStatsWire(raw);
      await this.redisCache.set(cacheKey, stats, GRIEVANCE_CACHE_CONFIG.TTL_SECONDS);
      return stats;
    } catch (error) {
      if (error instanceof GrievanceInvalidDateRangeException) throw error;
      this.logger.error(
        `Grievance stats failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new GrievanceQueryFailedException();
    }
  }
}
