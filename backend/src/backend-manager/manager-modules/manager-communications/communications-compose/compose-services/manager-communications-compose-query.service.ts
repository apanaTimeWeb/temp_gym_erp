// RESPONSIBILITY: Read-side service for audience segment recipients with tenant-scoped Redis cache (Rules 0G, 71, 94, 106).
// FLOW: QueryController -> QueryService -> ReadRepo/RedisCacheService -> Mapper -> wire DTO.

import { Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  COMPOSE_CACHE_CONFIG,
  COMPOSE_DEFAULTS,
  COMPOSE_LIMITS,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose.constants';
import { parseComposeSegment } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-domain/manager-communications-compose.domain';
import {
  ComposeInvalidSegmentException,
  ComposeQueryFailedException,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-exceptions/manager-communications-compose.exceptions';
import { toCommRecipientWire } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-mappers/manager-communications-compose.mapper';
import { ManagerCommComposeReadRepository } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-communications-compose-read.repository';

import type { SegmentRecipientsQueryDto } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-dto/manager-communications-compose-query.dto';
import type { SegmentRecipientsListResult } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-types/manager-communications-compose.types';

/** Read-only query service resolving targeted member segments inside verified JWT (gymId, branchId). */
@Injectable()
export class ManagerCommComposeQueryService {
  private readonly logger = new Logger(ManagerCommComposeQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerCommComposeReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  /** Resolves paginated recipients for a validated segment returning CommRecipient[] + PaginationMeta. */
  async findSegmentRecipients(
    rawSegment: string,
    query: SegmentRecipientsQueryDto,
  ): Promise<SegmentRecipientsListResult> {
    const segment = parseComposeSegment(rawSegment);
    if (!segment) throw new ComposeInvalidSegmentException();

    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? COMPOSE_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? COMPOSE_LIMITS.DEFAULT_LIMIT;

    try {
      const scope = `${gymId}:${branchId}`;
      const cacheKey = this.redisCache.buildKey(
        COMPOSE_CACHE_CONFIG.NAMESPACE,
        scope,
        `segment:${segment}:${page}:${limit}`,
      );
      const cached = await this.redisCache.get<SegmentRecipientsListResult>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const rawTz = await this.readRepo.findTenantTimezone(gymId);
      const safeTz = isValidIanaTimezone(rawTz) ? rawTz : COMPOSE_DEFAULTS.TIMEZONE;
      const todayDate = formatDateInTimezone(new Date(), safeTz);

      const { rows, total } = await this.readRepo.findSegmentRecipients({
        gymId,
        branchId,
        segment,
        todayDate,
        page,
        limit,
      });
      const result: SegmentRecipientsListResult = {
        data: rows.map(toCommRecipientWire),
        meta: buildPaginationMeta(total, page, limit),
      };
      await this.redisCache.set(cacheKey, result, COMPOSE_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.logger.error(
        `Compose segment query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new ComposeQueryFailedException();
    }
  }
}
