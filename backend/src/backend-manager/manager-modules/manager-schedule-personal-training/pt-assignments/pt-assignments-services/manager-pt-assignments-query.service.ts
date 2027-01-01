// RESPONSIBILITY: Read-only query service for PT KPIs, workload, packages & assignments (Rules 12, 39, 109).
// FLOW: QueryController -> QueryService -> ReadRepo -> Mapper -> ApiSuccess<T>.

import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  PT_ASSIGNMENT_LIMITS,
  PT_ASSIGNMENT_PATTERNS,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-constants/manager-pt-assignments.constants';
import {
  PtAssignmentNotFoundException,
  PtInvalidIdException,
  PtQueryFailedException,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-exceptions/manager-pt-assignments.exceptions';
import {
  toPtAssignmentWire,
  toPtPackageWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-mappers/manager-pt-assignments.mapper';
import { ManagerPtAssignmentsAnalyticsRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/manager-pt-assignments-analytics.repository';
import { ManagerPtAssignmentsReadRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/manager-pt-assignments-read.repository';

import type { ManagerPtAssignmentsListQueryDto } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-dto/manager-pt-assignments.dto';
import type {
  PtAssignmentListServiceResult,
  PtAssignmentWire,
  PtDashboardKpisWire,
  PtPackageWire,
  PtTrainerWorkloadWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-types/manager-pt-assignments.types';

/** Read-only query service propagating real DB failures honestly (never returning fake zeroes). */
@Injectable()
export class ManagerPtAssignmentsQueryService {
  private readonly logger = new Logger(ManagerPtAssignmentsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerPtAssignmentsReadRepository,
    private readonly analyticsRepo: ManagerPtAssignmentsAnalyticsRepository,
  ) {}

  async fetchKpis(): Promise<PtDashboardKpisWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    try {
      return await this.analyticsRepo.fetchDashboardKpis(gymId, branchId);
    } catch (error) {
      this.logger.error(`PT KPIs failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new PtQueryFailedException();
    }
  }

  async fetchWorkload(): Promise<PtTrainerWorkloadWire[]> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    try {
      return await this.analyticsRepo.fetchTrainerWorkload(gymId, branchId);
    } catch (error) {
      this.logger.error(`PT workload failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new PtQueryFailedException();
    }
  }

  async fetchPackages(): Promise<PtPackageWire[]> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const entities = await this.readRepo.findPackages(gymId, branchId);
      return entities.map(toPtPackageWire);
    } catch (error) {
      this.logger.error(`PT packages failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new PtQueryFailedException();
    }
  }

  async findAllAssignments(query: ManagerPtAssignmentsListQueryDto): Promise<PtAssignmentListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? PT_ASSIGNMENT_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? PT_ASSIGNMENT_LIMITS.DEFAULT_LIMIT;
    try {
      const { rows, total } = await this.readRepo.findPaginatedAssignments({
        gymId, branchId, page, limit, search: query.search, status: query.status, trainerId: query.trainerId,
      });
      return {
        data: { assignments: rows.map(toPtAssignmentWire), total, page, limit },
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      this.logger.error(`PT assignments list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new PtQueryFailedException();
    }
  }

  async findAssignmentByIdOrThrow(id: string): Promise<PtAssignmentWire> {
    if (!PT_ASSIGNMENT_PATTERNS.UUID.test(id)) throw new PtInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const row = await this.readRepo.findAssignmentById(gymId, branchId, id);
      if (!row) throw new PtAssignmentNotFoundException();
      return toPtAssignmentWire(row);
    } catch (error) {
      if (error instanceof PtAssignmentNotFoundException) throw error;
      this.logger.error(`PT assignment detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new PtQueryFailedException();
    }
  }
}
