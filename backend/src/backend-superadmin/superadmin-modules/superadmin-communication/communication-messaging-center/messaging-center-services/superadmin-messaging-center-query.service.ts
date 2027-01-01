// RESPONSIBILITY: Read-side CQRS query service for paginated messages and active tenant dropdown (Rules 48, 80, 94).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mappers -> buildPaginationMeta().

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import {
  mapMessageRowToWire,
  mapMessagingTenantToWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-mappers/superadmin-messaging-center.mapper';
import { SuperadminMessagingReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-repositories/superadmin-messaging-center-read.repository';

import type { SuperadminMessagesListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-dto/superadmin-messages-list-query.dto';
import type {
  MessagingTenantWireItem,
  TenantMessageWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Read-only CQRS service powering GET routes in communication-messaging-center. */
@Injectable()
export class SuperadminMessagingQueryService {
  constructor(private readonly readRepo: SuperadminMessagingReadRepository) {}

  /**
   * Lists filtered, paginated direct tenant messages with canonical PaginationMeta.
   * @param query - Validated pagination, search, channel, date bounds, and format params.
   * @returns Wire messages, pagination metadata, and message summary.
   */
  async listMessages(
    query: SuperadminMessagesListQueryDto,
  ): Promise<{ data: TenantMessageWireItem[]; meta: PaginationMeta; message: string }> {
    const { rows, total } = await this.readRepo.listMessages(query);
    return {
      data: rows.map(mapMessageRowToWire),
      meta: buildPaginationMeta(total, query.page, query.limit),
      message: 'Messages loaded.',
    };
  }

  /**
   * Returns bounded PII-free active gyms for the compose recipient selector.
   * @returns Array of { id, name, plan } objects.
   */
  async listTenants(): Promise<MessagingTenantWireItem[]> {
    const rows = await this.readRepo.listTenants();
    return rows.map(mapMessagingTenantToWire);
  }
}
