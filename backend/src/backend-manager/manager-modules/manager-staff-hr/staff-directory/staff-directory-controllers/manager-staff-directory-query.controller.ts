// RESPONSIBILITY: Thin read-only HTTP controller owning staff list, attendance history, and profile detail (Rules 9, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> safe ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  ListStaffQueryDto,
  StaffAttendanceQueryDto,
  StaffFormatQueryDto,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-dto/manager-staff-directory-query.dto';
import {
  StaffAttendanceHistoryResponseDto,
  StaffListResponseDto,
  StaffResponseDto,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-dto/manager-staff-directory-response.dto';
import { StaffDirUnauthenticatedException } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-exceptions/manager-staff-directory.exceptions';
import {
  mapStaffAttendanceToRag,
  mapStaffDetailToRag,
  mapStaffListToRag,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-mappers/manager-staff-directory.mapper';
import { ManagerStaffDirectoryQueryService } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-services/manager-staff-directory-query.service';

import type {
  StaffAttendanceWire,
  StaffPaginatedResult,
  StaffWire,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-types/manager-staff-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning GET /api/v1/manager/hr/staff* routes. */
@ApiTags('Manager — Staff Directory')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/hr')
export class ManagerStaffDirectoryQueryController {
  constructor(private readonly queryService: ManagerStaffDirectoryQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ staff: StaffWire[]; total: number }>(mapStaffListToRag)
  @Get('staff')
  @ApiOperation({ summary: 'List branch staff directory' })
  @ApiResponse({ status: HttpStatus.OK, type: StaffListResponseDto })
  async listStaff(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ListStaffQueryDto,
  ): Promise<StaffPaginatedResult<{ staff: StaffWire[]; total: number }>> {
    if (!actor) throw new StaffDirUnauthenticatedException();
    return this.queryService.listStaff(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ history: StaffAttendanceWire[] }>(mapStaffAttendanceToRag)
  @Get('staff/:staffId/attendance')
  @ApiOperation({ summary: 'Fetch monthly staff attendance history' })
  @ApiResponse({ status: HttpStatus.OK, type: StaffAttendanceHistoryResponseDto })
  async getStaffAttendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('staffId') staffId: string,
    @Query() query: StaffAttendanceQueryDto,
  ): Promise<{ history: StaffAttendanceWire[] }> {
    if (!actor) throw new StaffDirUnauthenticatedException();
    return this.queryService.getStaffAttendance(staffId, query.month);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<StaffWire>(mapStaffDetailToRag)
  @Get('staff/:id')
  @ApiOperation({ summary: 'Get safe staff profile detail' })
  @ApiResponse({ status: HttpStatus.OK, type: StaffResponseDto })
  async getStaffById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: StaffFormatQueryDto,
  ): Promise<StaffWire> {
    if (!actor) throw new StaffDirUnauthenticatedException();
    return this.queryService.getStaffById(id);
  }
}
