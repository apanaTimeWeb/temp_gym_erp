// RESPONSIBILITY: Read-only orchestration service for staff directory list, detail, and attendance history (Rules 15, 16, 53).
// FLOW: QueryController -> QueryService -> ReadRepository -> safe wire DTOs / PaginationMeta.

import { HttpException, Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  STAFF_DIR_LIMITS,
  STAFF_DIR_MESSAGES,
  STAFF_DIR_PATTERNS,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-constants/manager-staff-directory.constants';
import {
  StaffDirInvalidIdException,
  StaffDirInvalidMonthException,
  StaffDirNotFoundException,
  StaffDirOperationFailedException,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-exceptions/manager-staff-directory.exceptions';
import {
  toStaffAttendanceWire,
  toStaffWire,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-mappers/manager-staff-directory.mapper';
import { ManagerStaffDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-repositories/manager-staff-directory-read.repository';

import type { ListStaffQueryDto } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-dto/manager-staff-directory-query.dto';
import type {
  StaffAttendanceWire,
  StaffPaginatedResult,
  StaffWire,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-types/manager-staff-directory.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

function buildMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
}

/** Coordinates branch-scoped staff directory reads and staff attendance lookups. */
@Injectable()
export class ManagerStaffDirectoryQueryService {
  private readonly logger = new Logger(ManagerStaffDirectoryQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerStaffDirectoryReadRepository,
  ) {}

  async listStaff(query: ListStaffQueryDto): Promise<StaffPaginatedResult<{ staff: StaffWire[]; total: number }>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const page = query.page ?? STAFF_DIR_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? STAFF_DIR_LIMITS.DEFAULT_LIMIT;
    try {
      const { rows, total } = await this.readRepo.findStaffList(gymId, branchId, {
        search: query.search, role: query.role, page, limit,
      });
      return { data: { staff: rows.map(toStaffWire), total }, meta: buildMeta(total, page, limit), message: STAFF_DIR_MESSAGES.LIST_FETCHED };
    } catch (error) {
      return this.rethrowSafe('listStaff', error);
    }
  }

  async getStaffById(id: string): Promise<StaffWire> {
    if (!STAFF_DIR_PATTERNS.UUID.test(id)) throw new StaffDirInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    try {
      const row = await this.readRepo.findStaffById(gymId, branchId, id);
      if (!row) throw new StaffDirNotFoundException();
      return toStaffWire(row);
    } catch (error) {
      return this.rethrowSafe('getStaffById', error);
    }
  }

  async getStaffAttendance(staffId: string, month: string): Promise<{ history: StaffAttendanceWire[] }> {
    if (!STAFF_DIR_PATTERNS.UUID.test(staffId)) throw new StaffDirInvalidIdException();
    if (!STAFF_DIR_PATTERNS.MONTH.test(month)) throw new StaffDirInvalidMonthException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    try {
      const { exists, rows } = await this.readRepo.findStaffAttendanceByMonth(gymId, branchId, staffId, month);
      if (!exists) throw new StaffDirNotFoundException();
      return { history: rows.map(toStaffAttendanceWire) };
    } catch (error) {
      return this.rethrowSafe('getStaffAttendance', error);
    }
  }

  private rethrowSafe(op: string, error: unknown): never {
    if (error instanceof HttpException) throw error;
    this.logger.error(`[staff-directory:${op}] requestId=${this.tenantContext.getRequestId()}`, error instanceof Error ? error.stack : undefined);
    throw new StaffDirOperationFailedException();
  }
}
