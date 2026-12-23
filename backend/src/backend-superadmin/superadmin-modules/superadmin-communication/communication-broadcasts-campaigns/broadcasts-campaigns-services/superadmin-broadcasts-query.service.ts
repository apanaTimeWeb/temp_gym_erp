// RESPONSIBILITY: Read-side CQRS query service for broadcasts list, tenant picker, and recipient count (Rules 48, 80, 94).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mappers -> buildPaginationMeta() -> ResponseInterceptor.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { mapBroadcastTenantToWire } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-mappers/superadmin-broadcasts-campaigns-delivery.mapper';
import { mapBroadcastRowToWire } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-mappers/superadmin-broadcasts-campaigns.mapper';
import { SuperadminBroadcastsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-read.repository';

import type { SuperadminBroadcastsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-dto/superadmin-broadcasts-list-query.dto';
import type {
  BroadcastRecipientCountWireItem,
  BroadcastTenantWireItem,
  BroadcastWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Read-only CQRS service powering GET routes in communication-broadcasts-campaigns. */
@Injectable()
export class SuperadminBroadcastsQueryService {
  constructor(private readonly readRepo: SuperadminBroadcastsReadRepository) {}

  /**
   * Lists filtered, paginated platform broadcasts with canonical PaginationMeta.
   * @param query - Validated pagination, search, status, and format parameters.
   * @returns Wire items, canonical pagination meta, and localized message fallback.
   */
  async listBroadcasts(
    query: SuperadminBroadcastsListQueryDto,
  ): Promise<{ data: BroadcastWireItem[]; meta: PaginationMeta; message: string }> {
    const { rows, total } = await this.readRepo.listBroadcasts(query);
    return {
      data: rows.map(mapBroadcastRowToWire),
      meta: buildPaginationMeta(total, query.page, query.limit),
      message: 'Broadcasts loaded.',
    };
  }

  /**
   * Returns a bounded PII-free list of active gyms for broadcast targeting.
   * @returns Minimal tenant picker rows without owner name or phone.
   */
  async listTenants(): Promise<BroadcastTenantWireItem[]> {
    const rows = await this.readRepo.listTenants();
    return rows.map(mapBroadcastTenantToWire);
  }

  /**
   * Counts active gyms eligible for unscoped all-tenant broadcasts.
   * @returns Live count wrapper matching FE recipient-count schema.
   */
  async getRecipientCount(): Promise<BroadcastRecipientCountWireItem> {
    const count = await this.readRepo.countActiveRecipients();
    return { count };
  }
}
