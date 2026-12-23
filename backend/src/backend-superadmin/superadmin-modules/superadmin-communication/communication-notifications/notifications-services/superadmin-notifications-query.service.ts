// RESPONSIBILITY: Read-side CQRS service returning paginated actor-scoped notifications with PaginationMeta (Rules 48, 80, 94, 111).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> buildPaginationMeta().

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { mapNotificationRowToWire } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-mappers/superadmin-notifications.mapper';
import { SuperadminNotificationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-repositories/superadmin-notifications-read.repository';

import type { SuperadminNotificationsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-dto/superadmin-notifications-list-query.dto';
import type { NotificationWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Read-only CQRS service powering GET /api/v1/superadmin/messaging/notifications. */
@Injectable()
export class SuperadminNotificationsQueryService {
  constructor(private readonly readRepo: SuperadminNotificationsReadRepository) {}

  /**
   * Lists non-deleted notifications owned strictly by actorId with canonical PaginationMeta.
   * @param actorId - Authenticated Superadmin user UUID.
   * @param query - Validated pagination, severity type, unreadOnly, and format params.
   * @returns Wire notification array, PaginationMeta, and message summary.
   */
  async listNotifications(
    actorId: string,
    query: SuperadminNotificationsListQueryDto,
  ): Promise<{ data: NotificationWireItem[]; meta: PaginationMeta; message: string }> {
    const { rows, total } = await this.readRepo.listForUser(actorId, query);
    return {
      data: rows.map(mapNotificationRowToWire),
      meta: buildPaginationMeta(total, query.page, query.limit),
      message: 'Notifications loaded.',
    };
  }
}
