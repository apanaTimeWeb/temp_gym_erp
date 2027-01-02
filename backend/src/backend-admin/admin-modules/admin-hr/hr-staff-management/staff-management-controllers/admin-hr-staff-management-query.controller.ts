// RESPONSIBILITY: Thin read-only HTTP controller for HR Staff Directory GET endpoints with RAG projection (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AdminHrStaffDetailQueryDto,
  AdminHrStaffListQueryDto,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-dto/admin-hr-staff-management-query.dto';
import {
  StaffListDataResponseDto,
  StaffResponseDto,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-dto/admin-hr-staff-management-response.dto';
import { HrStaffUnauthenticatedException } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-exceptions/admin-hr-staff-management.exceptions';
import {
  mapStaffDetailToRag,
  mapStaffListToRag,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-mappers/admin-hr-staff-management-rag.mapper';
import { AdminHrStaffManagementQueryService } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-query.service';

import type {
  StaffListResult,
  StaffWire,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-types/admin-hr-staff-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only CQRS-lite query controller for `admin-hr/hr-staff-management`. */
@ApiTags('Admin — HR Staff Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/hr/staff')
export class AdminHrStaffManagementQueryController {
  constructor(private readonly queryService: AdminHrStaffManagementQueryService) {}

  /** Lists paginated staff records with server-side filters, sort, and masked PII (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ staff: StaffWire[]; total: number }>(mapStaffListToRag)
  @Get()
  @ApiOperation({ summary: 'List paginated gym staff directory with read-only finance summaries' })
  @ApiResponse({ status: HttpStatus.OK, type: StaffListDataResponseDto, description: 'Staff directory loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'ADMIN role and verified gym context required.' })
  async fetchStaff(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminHrStaffListQueryDto,
  ): Promise<StaffListResult> {
    if (!actor) throw new HrStaffUnauthenticatedException();
    return this.queryService.fetchStaff(query);
  }

  /** Lists trainer leave requests scoped to authenticated gym (IMP-0066). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('leaves')
  @ApiOperation({ summary: 'List staff/trainer leave requests awaiting approval' })
  async listLeaveRequests(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query('status') status?: string,
  ): Promise<unknown[]> {
    if (!actor) throw new HrStaffUnauthenticatedException();
    return this.queryService.fetchStaffLeaves(status);
  }

  /** Fetches one staff member detail record with masked PII (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<StaffWire>(mapStaffDetailToRag)
  @Get(':id')
  @ApiParam({ name: 'id', description: 'Staff UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Get single staff member detail (PII masked)' })
  @ApiResponse({ status: HttpStatus.OK, type: StaffResponseDto, description: 'Staff detail loaded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Staff member not found.' })
  async fetchStaffById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: AdminHrStaffDetailQueryDto,
  ): Promise<StaffWire> {
    if (!actor) throw new HrStaffUnauthenticatedException();
    return this.queryService.fetchStaffById(id);
  }
}
