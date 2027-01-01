// RESPONSIBILITY: Read-side CQRS service for GET /superadmin/usage-meters (Rules 7, 71, 94).
// FLOW: QueryController -> QueryService -> resolveUsageDateBounds -> ReadRepository -> Mapper -> ApiSuccess.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { resolveUsageDateBounds } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-domain/superadmin-billing-usage-meters-dashboard.domain';
import { mapUsageMeterRowToWire } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-mappers/superadmin-billing-usage-meters-dashboard.mapper';
import { SuperadminBillingUsageMetersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-repositories/superadmin-billing-usage-meters-read.repository';

import type { SuperadminUsageMetersListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-dto/superadmin-billing-usage-meters-list-query.dto';
import type { UsageMeterWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-types/superadmin-billing-usage-meters-dashboard.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Read service aggregating daily tenant usage meters over validated date windows. */
@Injectable()
export class SuperadminBillingUsageMetersQueryService {
  constructor(private readonly readRepo: SuperadminBillingUsageMetersReadRepository) {}

  /** Returns paginated tenant usage meter cards with canonical PaginationMeta. */
  async listUsageMeters(
    query: SuperadminUsageMetersListQueryDto,
  ): Promise<{ data: UsageMeterWireItem[]; meta: PaginationMeta; message: string }> {
    const bounds = resolveUsageDateBounds({
      range: query.range,
      from: query.from,
      to: query.to,
    });
    const { rows, total } = await this.readRepo.listAggregated(bounds, query.page, query.limit);
    return {
      data: rows.map(mapUsageMeterRowToWire),
      meta: buildPaginationMeta(total, query.page, query.limit),
      message: 'Usage meters loaded.',
    };
  }
}
