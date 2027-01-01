// RESPONSIBILITY: Read-side service for maintenance queue list, detail, and KPI stats with scoped caching (Rules 0G, 71, 94, 106).
// FLOW: QueryController -> QueryService -> ReadRepo/RedisCacheService -> Mapper -> wire DTO.

import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  MAINTENANCE_CACHE_CONFIG,
  MAINTENANCE_LIMITS,
  MAINTENANCE_PATTERNS,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests.constants';
import { isValidMaintenanceCivilDate } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-domain/manager-maintenance-requests.domain';
import {
  MaintenanceInvalidDateRangeException,
  MaintenanceInvalidIdException,
  MaintenanceNotFoundException,
  MaintenanceQueryFailedException,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-exceptions/manager-maintenance-requests.exceptions';
import {
  toMaintenanceDomain,
  toMaintenanceStatsWire,
  toMaintenanceWire,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-mappers/manager-maintenance-requests.mapper';
import { ManagerMaintenanceRequestsReadRepository } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/manager-maintenance-requests-read.repository';

import type {
  ManagerMaintenanceListQueryDto,
  ManagerMaintenanceStatsQueryDto,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-dto/manager-maintenance-requests-query.dto';
import type {
  MaintenanceListServiceResult,
  MaintenanceStatsWire,
  MaintenanceTicketWire,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-types/manager-maintenance-requests.types';

/** Read-only query service strictly scoped to verified JWT (gymId, branchId). */
@Injectable()
export class ManagerMaintenanceRequestsQueryService {
  private readonly logger = new Logger(ManagerMaintenanceRequestsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerMaintenanceRequestsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private assertValidBounds(startDate?: string, endDate?: string): void {
    if (startDate && !isValidMaintenanceCivilDate(startDate)) {
      throw new MaintenanceInvalidDateRangeException();
    }
    if (endDate && !isValidMaintenanceCivilDate(endDate)) {
      throw new MaintenanceInvalidDateRangeException();
    }
    if (startDate && endDate && startDate > endDate) {
      throw new MaintenanceInvalidDateRangeException();
    }
  }

  /** Lists paginated, filtered, and sorted maintenance tickets returning MaintenanceTicket[] + PaginationMeta. */
  async findAllMaintenanceRequests(
    query: ManagerMaintenanceListQueryDto,
  ): Promise<MaintenanceListServiceResult> {
    this.assertValidBounds(query.startDate, query.endDate);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? MAINTENANCE_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? MAINTENANCE_LIMITS.DEFAULT_LIMIT;

    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const { entities, total } = await this.readRepo.findPaginated({
        gymId,
        branchId,
        search: query.search,
        status: query.status,
        priority: query.priority,
        startDate: query.startDate,
        endDate: query.endDate,
        sortKey: query.sortBy ?? 'reportedAt',
        sortDir: query.sortOrder ?? 'desc',
        page,
        limit,
        timezone,
      });

      return {
        data: entities.map((entity) => toMaintenanceWire(toMaintenanceDomain(entity))),
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      this.logger.error(
        `Maintenance list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new MaintenanceQueryFailedException();
    }
  }

  /** Fetches a single maintenance ticket strictly inside caller (gymId, branchId) scope. */
  async findMaintenanceByIdOrThrow(id: string): Promise<MaintenanceTicketWire> {
    if (!MAINTENANCE_PATTERNS.UUID.test(id)) throw new MaintenanceInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const entity = await this.readRepo.findById(gymId, branchId, id);
      if (!entity) throw new MaintenanceNotFoundException();
      return toMaintenanceWire(toMaintenanceDomain(entity));
    } catch (error) {
      if (error instanceof MaintenanceNotFoundException) throw error;
      this.logger.error(
        `Maintenance detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new MaintenanceQueryFailedException();
    }
  }

  /** Returns queue KPI counters computed in tenant business_timezone with versioned Redis cache. */
  async fetchStats(query: ManagerMaintenanceStatsQueryDto): Promise<MaintenanceStatsWire> {
    this.assertValidBounds(query.startDate, query.endDate);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const scope = `${gymId}:${branchId}`;
      const verKey = this.redisCache.buildKey(
        MAINTENANCE_CACHE_CONFIG.NAMESPACE,
        scope,
        MAINTENANCE_CACHE_CONFIG.STATS_VERSION_KEY,
      );
      const verCached = await this.redisCache.get<string>(verKey);
      const version = verCached.status === 'HIT' && verCached.value ? verCached.value : 'v0';
      const cacheKey = this.redisCache.buildKey(
        MAINTENANCE_CACHE_CONFIG.NAMESPACE,
        scope,
        `${MAINTENANCE_CACHE_CONFIG.STATS_PREFIX}:${version}:${query.startDate ?? 'all'}:${query.endDate ?? 'all'}`,
      );
      const cached = await this.redisCache.get<MaintenanceStatsWire>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const raw = await this.readRepo.getStats(gymId, branchId, query.startDate, query.endDate, timezone);
      const stats = toMaintenanceStatsWire(raw);
      await this.redisCache.set(cacheKey, stats, MAINTENANCE_CACHE_CONFIG.TTL_SECONDS);
      return stats;
    } catch (error) {
      this.logger.error(
        `Maintenance stats failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new MaintenanceQueryFailedException();
    }
  }
}
