// RESPONSIBILITY: Read-side service listing authenticated trainer leave requests with PaginationMeta (Rules 14, 15, 94).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> { data, meta, message }.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  TRAINER_LEAVE_DEFAULT_LIMIT,
  TRAINER_LEAVE_DEFAULT_PAGE,
  TRAINER_LEAVE_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';
import { TrainerLeaveStaffMissingException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-exceptions/trainer-operations-leave-requests.exceptions';
import { mapTrainerLeaveRowToWire } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-mappers/trainer-operations-leave-requests.mapper';
import { TrainerLeaveReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-repositories/trainer-operations-leave-requests-read.repository';

import type { TrainerLeavesListQueryDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-dto/trainer-operations-leave-requests-query.dto';
import type { TrainerLeavesPaginatedResult } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-types/trainer-operations-leave-requests.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query service for trainer personal leave requests. */
@Injectable()
export class TrainerLeaveQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerLeaveReadRepository,
  ) {}

  /** Lists paginated non-cancelled leave requests for authenticated trainer. */
  async listLeaves(
    actor: AuthenticatedActor,
    query: TrainerLeavesListQueryDto,
  ): Promise<TrainerLeavesPaginatedResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerLeaveStaffMissingException();
    const page = query.page ?? TRAINER_LEAVE_DEFAULT_PAGE;
    const limit = query.limit ?? TRAINER_LEAVE_DEFAULT_LIMIT;
    const { rows, total } = await this.readRepo.findLeavesPage({
      gymId,
      branchId,
      staffId: staff.id,
      status: query.status,
      page,
      limit,
    });
    return {
      data: rows.map((row) => mapTrainerLeaveRowToWire(row)),
      meta: buildPaginationMeta(total, page, limit),
      message: TRAINER_LEAVE_MESSAGES.LIST_FETCHED,
    };
  }
}
