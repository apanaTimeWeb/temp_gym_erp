// RESPONSIBILITY: Coordinates paginated trainer notification reads with JWT tenant scope and canonical PaginationMeta (Rules 0G, 17, 46, 94).
// FLOW: QueryController -> QueryService -> ReadRepository(TENANT_DB) -> Mapper -> PaginatedResponse.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { TRAINER_NOTIFICATIONS_MESSAGES } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';
import { TrainerAccountNotificationsMapper } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-mappers/trainer-account-notifications.mapper';
import { TrainerAccountNotificationsReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-repositories/trainer-account-notifications-read.repository';

import type { TrainerAccountNotificationsQueryDto } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-dto/trainer-account-notifications-query.dto';
import type { TrainerNotificationsPaginatedResult } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';

/** Read-only query service for paginated trainer notification inbox. */
@Injectable()
export class TrainerAccountNotificationsQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerAccountNotificationsReadRepository,
  ) {}

  /** Fetches scoped, filtered, and paginated trainer notifications with canonical PaginationMeta. */
  async listNotifications(
    userId: string,
    query: TrainerAccountNotificationsQueryDto,
  ): Promise<TrainerNotificationsPaginatedResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const sanitizedSearch = query.search ? sanitizePlainText(query.search) : '';

    const { rows, total } = await this.readRepo.findNotifications({
      gymId,
      branchId,
      recipientUserId: userId,
      page: query.page,
      limit: query.limit,
      filter: query.filter,
      type: query.type,
      search: sanitizedSearch,
    });

    const notifications = rows.map((row) =>
      TrainerAccountNotificationsMapper.toWireItem(TrainerAccountNotificationsMapper.toDomain(row)),
    );

    return {
      message: TRAINER_NOTIFICATIONS_MESSAGES.LIST_LOADED,
      data: { notifications, total },
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }
}
