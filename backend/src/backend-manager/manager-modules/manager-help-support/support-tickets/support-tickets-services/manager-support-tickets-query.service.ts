// RESPONSIBILITY: Read-side service for support tickets list, detail, and KPI stats with scoped caching (Rules 0G, 94, 106).
// FLOW: QueryController -> QueryService -> ReadRepo/RedisCacheService -> Mapper -> wire DTO.

import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SUPPORT_TICKET_CACHE_CONFIG,
  SUPPORT_TICKET_LIMITS,
  SUPPORT_TICKET_PATTERNS,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-constants/manager-support-tickets.constants';
import {
  SupportTicketInvalidIdException,
  SupportTicketNotFoundException,
  SupportTicketQueryFailedException,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-exceptions/manager-support-tickets.exceptions';
import {
  toSupportTicketDomain,
  toSupportTicketKpisWire,
  toSupportTicketWire,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-mappers/manager-support-tickets.mapper';
import { ManagerSupportTicketsReadRepository } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/manager-support-tickets-read.repository';

import type { ManagerSupportTicketsListQueryDto } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-dto/manager-support-tickets-query.dto';
import type {
  SupportTicketKpisWire,
  SupportTicketListServiceResult,
  SupportTicketWire,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-types/manager-support-tickets.types';

/** Read-only query service strictly scoped to verified JWT (gymId, branchId). */
@Injectable()
export class ManagerSupportTicketsQueryService {
  private readonly logger = new Logger(ManagerSupportTicketsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerSupportTicketsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  /** Lists paginated, filtered, and sorted support tickets returning SupportTicket[] + PaginationMeta. */
  async findAllTickets(query: ManagerSupportTicketsListQueryDto): Promise<SupportTicketListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? SUPPORT_TICKET_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? SUPPORT_TICKET_LIMITS.DEFAULT_LIMIT;

    try {
      const { entities, total } = await this.readRepo.findPaginated({
        gymId,
        branchId,
        search: query.search,
        status: query.status,
        priority: query.priority,
        category: query.category,
        sortKey: query.sortBy ?? 'updatedAt',
        sortDir: query.sortOrder ?? 'desc',
        page,
        limit,
      });

      return {
        data: entities.map((entity) => toSupportTicketWire(toSupportTicketDomain(entity))),
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      this.logger.error(
        `Support ticket list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new SupportTicketQueryFailedException();
    }
  }

  /** Fetches a single support ticket with full thread strictly inside caller (gymId, branchId) scope. */
  async findTicketByIdOrThrow(id: string): Promise<SupportTicketWire> {
    if (!SUPPORT_TICKET_PATTERNS.UUID.test(id)) throw new SupportTicketInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const entity = await this.readRepo.findById(gymId, branchId, id);
      if (!entity) throw new SupportTicketNotFoundException();
      return toSupportTicketWire(toSupportTicketDomain(entity));
    } catch (error) {
      if (error instanceof SupportTicketNotFoundException) throw error;
      this.logger.error(
        `Support ticket detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new SupportTicketQueryFailedException();
    }
  }

  /** Returns branch support ticket KPI counters with versioned Redis cache. */
  async fetchStats(): Promise<SupportTicketKpisWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const scope = `${gymId}:${branchId}`;
      const verKey = this.redisCache.buildKey(
        SUPPORT_TICKET_CACHE_CONFIG.NAMESPACE,
        scope,
        SUPPORT_TICKET_CACHE_CONFIG.STATS_VERSION_KEY,
      );
      const verCached = await this.redisCache.get<string>(verKey);
      const version = verCached.status === 'HIT' && verCached.value ? verCached.value : 'v0';
      const cacheKey = this.redisCache.buildKey(
        SUPPORT_TICKET_CACHE_CONFIG.NAMESPACE,
        scope,
        `${SUPPORT_TICKET_CACHE_CONFIG.STATS_PREFIX}:${version}`,
      );
      const cached = await this.redisCache.get<SupportTicketKpisWire>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const raw = await this.readRepo.getStats(gymId, branchId);
      const stats = toSupportTicketKpisWire(raw);
      await this.redisCache.set(cacheKey, stats, SUPPORT_TICKET_CACHE_CONFIG.TTL_SECONDS);
      return stats;
    } catch (error) {
      this.logger.error(
        `Support ticket stats failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new SupportTicketQueryFailedException();
    }
  }
}
