// RESPONSIBILITY: Read-side CQRS query service for broadcasts list, tenant picker, and recipient count (Rule 48).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mappers -> ResponseInterceptor.

import { Injectable } from '@nestjs/common';

import {
  mapBroadcastRowToWire,
  mapBroadcastTenantToWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-mappers/superadmin-broadcasts-campaigns.mapper';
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

  /** Returns filtered, paginated broadcasts and canonical pagination metadata. */
  async listBroadcasts(
    query: SuperadminBroadcastsListQueryDto,
  ): Promise<{ data: BroadcastWireItem[]; meta: PaginationMeta; message: string }> {
    const { rows, total } = await this.readRepo.listBroadcasts(query);
    const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
    return {
      data: rows.map(mapBroadcastRowToWire),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages,
        hasNextPage: totalPages > 0 && query.page < totalPages,
        hasPrevPage: query.page > 1 && totalPages > 0,
      },
      message: 'Broadcasts loaded.',
    };
  }

  /** Returns PII-free list of active gyms for target selection. */
  async listTenants(): Promise<BroadcastTenantWireItem[]> {
    const rows = await this.readRepo.listTenants();
    return rows.map(mapBroadcastTenantToWire);
  }

  /** Returns live count of active gyms eligible for unscoped broadcasts. */
  async getRecipientCount(): Promise<BroadcastRecipientCountWireItem> {
    const count = await this.readRepo.countActiveRecipients();
    return { count };
  }
}
