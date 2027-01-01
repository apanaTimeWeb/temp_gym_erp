// RESPONSIBILITY: Read-side service for communication automations list and detail with scoped versioned caching (Rules 0G, 94, 106).
// FLOW: QueryController -> QueryService -> ReadRepo/RedisCacheService -> Mapper -> wire DTO.

import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  AUTOMATION_CACHE_CONFIG,
  AUTOMATION_LIMITS,
  AUTOMATION_PATTERNS,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-constants/manager-communications-automations.constants';
import {
  CommAutomationInvalidIdException,
  CommAutomationNotFoundException,
  CommAutomationQueryFailedException,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-exceptions/manager-communications-automations.exceptions';
import {
  toCommAutomationDomain,
  toCommAutomationWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-mappers/manager-communications-automations.mapper';
import { ManagerCommAutomationsReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/manager-communications-automations-read.repository';

import type { ManagerCommAutomationsListQueryDto } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-dto/manager-communications-automations-query.dto';
import type {
  CommAutomationListServiceResult,
  CommAutomationWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-types/manager-communications-automations.types';

/** Read-only query service strictly scoped to verified JWT (gymId, branchId). */
@Injectable()
export class ManagerCommAutomationsQueryService {
  private readonly logger = new Logger(ManagerCommAutomationsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerCommAutomationsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  /** Lists paginated and filtered branch automation rules returning CommAutomation[] + PaginationMeta. */
  async findAllAutomations(
    query: ManagerCommAutomationsListQueryDto,
  ): Promise<CommAutomationListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? AUTOMATION_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? AUTOMATION_LIMITS.DEFAULT_LIMIT;

    try {
      const scope = `${gymId}:${branchId}`;
      const verKey = this.redisCache.buildKey(
        AUTOMATION_CACHE_CONFIG.NAMESPACE,
        scope,
        AUTOMATION_CACHE_CONFIG.LIST_VERSION_KEY,
      );
      const verCached = await this.redisCache.get<string>(verKey);
      const version = verCached.status === 'HIT' && verCached.value ? verCached.value : 'v0';
      const cacheKey = this.redisCache.buildKey(
        AUTOMATION_CACHE_CONFIG.NAMESPACE,
        scope,
        `list:${version}:${query.type ?? 'all'}:${query.channel ?? 'all'}:${String(query.enabled ?? 'all')}:${query.sortBy ?? 'triggerEvent'}:${query.sortOrder ?? 'asc'}:${page}:${limit}`,
      );
      const cached = await this.redisCache.get<CommAutomationListServiceResult>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const { entities, total } = await this.readRepo.findPaginated({
        gymId,
        branchId,
        type: query.type,
        channel: query.channel,
        enabled: query.enabled,
        sortKey: query.sortBy ?? 'triggerEvent',
        sortDir: query.sortOrder ?? 'asc',
        page,
        limit,
      });

      const result: CommAutomationListServiceResult = {
        data: entities.map((entity) => toCommAutomationWire(toCommAutomationDomain(entity))),
        meta: buildPaginationMeta(total, page, limit),
      };
      await this.redisCache.set(cacheKey, result, AUTOMATION_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.logger.error(
        `Automation list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new CommAutomationQueryFailedException();
    }
  }

  /** Fetches a single automation rule strictly inside caller (gymId, branchId) scope. */
  async findAutomationByIdOrThrow(id: string): Promise<CommAutomationWire> {
    if (!AUTOMATION_PATTERNS.UUID.test(id)) throw new CommAutomationInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const entity = await this.readRepo.findById(gymId, branchId, id);
      if (!entity) throw new CommAutomationNotFoundException();
      return toCommAutomationWire(toCommAutomationDomain(entity));
    } catch (error) {
      if (error instanceof CommAutomationNotFoundException) throw error;
      this.logger.error(
        `Automation detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new CommAutomationQueryFailedException();
    }
  }
}
