// RESPONSIBILITY: Orchestrates read-only branch directory queries, window validation, and DTO mapping (Rules 36, 62, 85, 86, 87, 89).
// FLOW: QueryController -> QueryService -> ReadRepository / BreakdownRepository -> Mapper -> ResponseDTO.

import { Injectable, Logger } from '@nestjs/common';

import {
  BRANCH_DIRECTORY_LIMITS,
  BranchStatus,
  BranchStatusFilter,
  BranchTimeRange,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';
import {
  AdminGymsBranchesDirectoryInvalidBranchIdException,
  AdminGymsBranchesDirectoryInvalidDateRangeException,
  AdminGymsBranchesDirectoryNotFoundException,
  AdminGymsBranchesDirectoryQueryFailedException,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-exceptions/admin-gyms-branches-directory.exceptions';
import { AdminGymsBranchesDirectoryMapper } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-mappers/admin-gyms-branches-directory.mapper';
import { AdminGymsBranchesDirectoryBreakdownRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/admin-gyms-branches-directory-breakdown.repository';
import { AdminGymsBranchesDirectoryReadRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-repositories/admin-gyms-branches-directory-read.repository';
import { resolveBranchDateWindow } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-services/admin-gyms-branches-directory-window.utils';

import type { AdminGymsBranchesDirectoryQueryDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-query.dto';
import type { AdminGymsBranchesDirectoryResponseDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-dto/admin-gyms-branches-directory-response.dto';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Pure read-only application service for Admin Branches Directory (zero write operations).
 * Enforces guard-clause validation, masks list-view PII, and never accepts `gymId` from callers (Rule 0G).
 */
@Injectable()
export class AdminGymsBranchesDirectoryQueryService {
  private readonly logger = new Logger(AdminGymsBranchesDirectoryQueryService.name);

  constructor(
    private readonly readRepo: AdminGymsBranchesDirectoryReadRepository,
    private readonly breakdownRepo: AdminGymsBranchesDirectoryBreakdownRepository,
  ) {}

  /**
   * Lists branches belonging to the authenticated admin's gym with Rule 118 financial aggregates.
   *
   * @param query - Validated range, custom dates, optional search, and status filter.
   * @returns Non-paginated bounded array of branch DTOs with list-view PII masked (Rule 43).
   * @throws AdminGymsBranchesDirectoryInvalidDateRangeException when custom dates are invalid.
   * @throws AdminGymsBranchesDirectoryQueryFailedException on unexpected database errors.
   */
  async findAllBranches(
    query: AdminGymsBranchesDirectoryQueryDto,
  ): Promise<AdminGymsBranchesDirectoryResponseDto[]> {
    const window = resolveBranchDateWindow(
      query.range ?? BranchTimeRange.MONTHLY,
      query.startDate,
      query.endDate,
      BRANCH_DIRECTORY_LIMITS.DEFAULT_TIMEZONE,
    );
    const statusFilter =
      query.status === BranchStatusFilter.ACTIVE
        ? BranchStatus.ACTIVE
        : query.status === BranchStatusFilter.INACTIVE
          ? BranchStatus.INACTIVE
          : undefined;

    try {
      const rows = await this.readRepo.findAll({
        search: query.search,
        status: statusFilter,
        startDate: window.startDate,
        endDate: window.endDate,
        startInstantUtc: window.startInstantUtc,
        endExclusiveInstantUtc: window.endExclusiveInstantUtc,
        todayInBranchTz: window.todayInBranchTz,
      });
      return rows.map((row) =>
        AdminGymsBranchesDirectoryMapper.toResponseDto(
          AdminGymsBranchesDirectoryMapper.toDomain(row),
          true,
        ),
      );
    } catch (error) {
      if (error instanceof AdminGymsBranchesDirectoryInvalidDateRangeException) throw error;
      this.logger.error('Failed to query branches directory list', error instanceof Error ? error.stack : undefined);
      throw new AdminGymsBranchesDirectoryQueryFailedException();
    }
  }

  /**
   * Loads one branch plus its four detail-drawer collections (revenue, expenses, staff, members).
   *
   * @param branchId - Route parameter validated as UUID.
   * @param query - Validated range and optional custom date bounds.
   * @returns Branch detail DTO with unmasked authorized branch contact fields (Rule 43).
   * @throws AdminGymsBranchesDirectoryInvalidBranchIdException when `branchId` is not a UUID.
   * @throws AdminGymsBranchesDirectoryNotFoundException when missing or outside caller tenant.
   */
  async findBranchByIdOrThrow(
    branchId: string,
    query: AdminGymsBranchesDirectoryQueryDto,
  ): Promise<AdminGymsBranchesDirectoryResponseDto> {
    if (!UUID_PATTERN.test(branchId)) {
      throw new AdminGymsBranchesDirectoryInvalidBranchIdException();
    }
    const window = resolveBranchDateWindow(
      query.range ?? BranchTimeRange.MONTHLY,
      query.startDate,
      query.endDate,
      BRANCH_DIRECTORY_LIMITS.DEFAULT_TIMEZONE,
    );
    try {
      const summary = await this.readRepo.findByIdOrThrow(branchId, window.startDate, window.endDate);
      const breakdownFilters = {
        branchId: summary.id,
        currency: summary.currency.trim().toUpperCase(),
        timezone: summary.timezone || BRANCH_DIRECTORY_LIMITS.DEFAULT_TIMEZONE,
        startDate: window.startDate,
        endDate: window.endDate,
        startInstantUtc: window.startInstantUtc,
        endExclusiveInstantUtc: window.endExclusiveInstantUtc,
      };
      const [revenueItems, expenseItems, staffList, studentList] = await Promise.all([
        this.breakdownRepo.findRevenueItems(breakdownFilters),
        this.breakdownRepo.findExpenseItems(breakdownFilters),
        this.breakdownRepo.findStaffList(summary.id),
        this.breakdownRepo.findStudentList(summary.id),
      ]);
      const domain = AdminGymsBranchesDirectoryMapper.toDomain(summary, {
        revenueItems,
        expenseItems,
        staffList,
        studentList,
      });
      return AdminGymsBranchesDirectoryMapper.toResponseDto(domain, false);
    } catch (error) {
      if (
        error instanceof AdminGymsBranchesDirectoryNotFoundException ||
        error instanceof AdminGymsBranchesDirectoryInvalidDateRangeException
      ) {
        throw error;
      }
      this.logger.error(`Failed to load branch detail branchId=${branchId}`, error instanceof Error ? error.stack : undefined);
      throw new AdminGymsBranchesDirectoryQueryFailedException();
    }
  }
}
