// RESPONSIBILITY: Read-only query service for recipient notifications inbox with user+tenant-scoped Redis caching.
// FLOW: QueryController -> QueryService -> RedisCacheService / ReadRepo -> Mapper -> ApiResponse.

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  NOTIFICATIONS_CACHE_CONFIG,
  NOTIFICATIONS_MESSAGES,
  NOTIFICATIONS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-constants/admin-communication-notifications-center.constants';
import {
  NotificationsInvalidIdException,
  NotificationsQueryFailedException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-exceptions/admin-communication-notifications-center.exceptions';
import { mapNotificationRow } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-mappers/admin-communication-notifications-center.mapper';
import { AdminCommNotifsReadRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/admin-communication-notifications-center-read.repository';

import type { AdminNotificationsQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-dto/admin-communication-notifications-center-query.dto';
import type { NotificationListResult } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-types/admin-communication-notifications-center.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query service strictly isolating cache & DB reads to `(gymId, actor.userId)`. */
@Injectable()
export class AdminCommNotifsQueryService {
  private readonly logger = new Logger(AdminCommNotifsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: AdminCommNotifsReadRepository,
  ) {}

  private async getCacheVersion(gymId: string, userId: string): Promise<string> {
    const key = this.redisCache.buildKey(NOTIFICATIONS_CACHE_CONFIG.NAMESPACE, gymId, `ver:${userId}`);
    const hit = await this.redisCache.get<string>(key);
    return hit.status === CACHE_HEADER_VALUES.HIT && hit.value ? hit.value : 'v1';
  }

  async fetchNotifications(actor: AuthenticatedActor, query: AdminNotificationsQueryDto): Promise<NotificationListResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const branchId = query.branchId && query.branchId.toUpperCase() !== 'ALL' ? query.branchId : undefined;
      if (branchId && !NOTIFICATIONS_PATTERNS.UUID.test(branchId)) throw new NotificationsInvalidIdException();

      const ver = await this.getCacheVersion(gymId, actor.userId);
      const cacheKey = this.redisCache.buildKey(
        NOTIFICATIONS_CACHE_CONFIG.NAMESPACE,
        gymId,
        `${actor.userId}:${ver}:${query.page}:${query.limit}:${String(query.read ?? 'ALL')}:${branchId ?? 'ALL'}`,
      );
      const cached = await this.redisCache.get<{ data: NotificationListResult['data']; meta: NotificationListResult['meta'] }>(cacheKey);
      if (cached.status === CACHE_HEADER_VALUES.HIT && cached.value) {
        return { success: true, message: NOTIFICATIONS_MESSAGES.LIST_FETCHED, ...cached.value, requestId };
      }

      const { rows, total } = await this.readRepo.findPaginated({
        gymId,
        recipientUserId: actor.userId,
        read: query.read,
        branchId,
        page: query.page,
        limit: query.limit,
      });
      const totalPages = Math.max(1, Math.ceil(total / query.limit));
      const payload = {
        data: rows.map(mapNotificationRow),
        meta: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages,
          hasNextPage: query.page < totalPages,
          hasPrevPage: query.page > 1,
        },
      };
      await this.redisCache.set(cacheKey, payload, NOTIFICATIONS_CACHE_CONFIG.TTL_SECONDS);
      return { success: true, message: NOTIFICATIONS_MESSAGES.LIST_FETCHED, ...payload, requestId };
    } catch (error) {
      if (error instanceof NotificationsInvalidIdException) throw error;
      this.logger.error(`Notifications list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new NotificationsQueryFailedException();
    }
  }
}
