// RESPONSIBILITY: Read-side CQRS service for SaaS plans catalog, detail lookup, and business-controls (Rules 7, 94).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mappers -> HTTP response.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { SuperadminPlanNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';
import {
  mapBusinessControlsToWire,
  mapPlanRowToWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-mappers/superadmin-billing-plans-management.mapper';
import { SuperadminBillingPlansReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/superadmin-billing-plans-read.repository';

import type { SuperadminPlansListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-list-query.dto';
import type {
  PlanBusinessControlsWirePayload,
  PlanWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Read service serving paginated plans, single plan detail, and V1 business-controls. */
@Injectable()
export class SuperadminBillingPlansQueryService {
  constructor(private readonly readRepo: SuperadminBillingPlansReadRepository) {}

  /** Returns filtered, sorted, paginated SaaS subscription plans with canonical PaginationMeta. */
  async listPlans(
    query: SuperadminPlansListQueryDto,
  ): Promise<{ data: PlanWireItem[]; meta: PaginationMeta; message: string }> {
    const { rows, total } = await this.readRepo.listPlans(
      {
        search: query.search,
        status: query.status,
        sortBy: query.sortBy,
        order: query.order,
      },
      query.page,
      query.limit,
    );
    return {
      data: rows.map(mapPlanRowToWire),
      meta: buildPaginationMeta(total, query.page, query.limit),
      message: 'Plans loaded.',
    };
  }

  /** Loads one non-deleted SaaS plan by UUID (throws 404 when absent). */
  async getPlanById(planId: string): Promise<PlanWireItem> {
    const row = await this.readRepo.findById(planId);
    if (!row) throw new SuperadminPlanNotFoundException();
    return mapPlanRowToWire(row);
  }

  /** Returns real catalog snapshots, version markers, empty addons[], and pending upgrade migration metrics. */
  async getBusinessControls(): Promise<PlanBusinessControlsWirePayload> {
    const { plans, migration } = await this.readRepo.fetchBusinessControls();
    return mapBusinessControlsToWire({ plans, migration });
  }
}
