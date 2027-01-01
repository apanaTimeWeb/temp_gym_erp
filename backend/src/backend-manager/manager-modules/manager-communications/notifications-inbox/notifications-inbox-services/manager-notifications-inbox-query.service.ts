// RESPONSIBILITY: Read-side service for recipient-scoped notifications list and KPIs with versioned caching (Rules 0G, 71, 94, 106).
// FLOW: QueryController -> QueryService -> ReadRepo/RedisCacheService -> Mapper -> ApiSuccess<T>.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  NOTIFS_INBOX_CACHE_CONFIG,
  NOTIFS_INBOX_DEFAULTS,
  NOTIFS_INBOX_LIMITS,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox.constants';
import { NotifsInboxQueryFailedException } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-exceptions/manager-notifications-inbox.exceptions';
import {
  toNotifInboxKpiWire,
  toNotifInboxWire,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-mappers/manager-notifications-inbox.mapper';
import { ManagerNotifsInboxReadRepository } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-repositories/manager-notifications-inbox-read.repository';

import type { NotifsInboxListQueryDto } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-dto/manager-notifications-inbox-query.dto';
import type {
  NotifInboxKpiWire,
  NotifInboxListServiceResult,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-types/manager-notifications-inbox.types';

/** Read-only query service strictly scoped to verified JWT (gymId, branchId, actor.userId). */
@Injectable()
export class ManagerNotifsInboxQueryService {
  private readonly logger = new Logger(ManagerNotifsInboxQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerNotifsInboxReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async resolveVersion(scope: string): Promise<string> {
    const verKey = this.redisCache.buildKey(
      NOTIFS_INBOX_CACHE_CONFIG.NAMESPACE,
      scope,
      NOTIFS_INBOX_CACHE_CONFIG.LIST_VERSION_KEY,
    );
    const verCached = await this.redisCache.get<string>(verKey);
    return verCached.status === 'HIT' && verCached.value ? verCached.value : 'v0';
  }

  /** Lists paginated notifications owned by the authenticated manager. */
  async findNotifications(
    recipientUserId: string,
    query: NotifsInboxListQueryDto,
  ): Promise<NotifInboxListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? NOTIFS_INBOX_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? NOTIFS_INBOX_LIMITS.DEFAULT_LIMIT;

    try {
      const scope = `${gymId}:${branchId}:${recipientUserId}`;
      const version = await this.resolveVersion(scope);
      const searchHash = query.search
        ? createHash('sha256').update(query.search).digest('hex').slice(0, 16)
        : 'all';
      const cacheKey = this.redisCache.buildKey(
        NOTIFS_INBOX_CACHE_CONFIG.NAMESPACE,
        scope,
        `list:${version}:${searchHash}:${query.type ?? 'all'}:${query.priority ?? 'all'}:${query.status ?? 'all'}:${page}:${limit}`,
      );
      const cached = await this.redisCache.get<NotifInboxListServiceResult>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const { rows, total } = await this.readRepo.findNotifications({
        gymId,
        branchId,
        recipientUserId,
        search: query.search,
        type: query.type,
        priority: query.priority,
        status: query.status,
        page,
        limit,
      });
      const result: NotifInboxListServiceResult = {
        data: { notifications: rows.map(toNotifInboxWire), total },
        meta: buildPaginationMeta(total, page, limit),
      };
      await this.redisCache.set(cacheKey, result, NOTIFS_INBOX_CACHE_CONFIG.TTL_SECONDS);
      return result;
    } catch (error) {
      this.logger.error(
        `Notifications list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new NotifsInboxQueryFailedException();
    }
  }

  /** Computes recipient-scoped notification KPIs anchored to tenant IANA business_timezone (Rule 71). */
  async getKpis(recipientUserId: string): Promise<NotifInboxKpiWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const scope = `${gymId}:${branchId}:${recipientUserId}`;
      const version = await this.resolveVersion(scope);
      const cacheKey = this.redisCache.buildKey(
        NOTIFS_INBOX_CACHE_CONFIG.NAMESPACE,
        scope,
        `kpis:${version}`,
      );
      const cached = await this.redisCache.get<NotifInboxKpiWire>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const rawTz = await this.readRepo.findTenantTimezone(gymId);
      const safeTz = isValidIanaTimezone(rawTz) ? rawTz : NOTIFS_INBOX_DEFAULTS.TIMEZONE;
      const todayDate = formatDateInTimezone(new Date(), safeTz);

      const row = await this.readRepo.aggregateKpis(gymId, branchId, recipientUserId, todayDate, safeTz);
      const kpis = toNotifInboxKpiWire(row);
      await this.redisCache.set(cacheKey, kpis, NOTIFS_INBOX_CACHE_CONFIG.TTL_SECONDS);
      return kpis;
    } catch (error) {
      this.logger.error(
        `Notifications KPIs failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new NotifsInboxQueryFailedException();
    }
  }
}
