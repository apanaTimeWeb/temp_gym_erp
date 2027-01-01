// RESPONSIBILITY: Thin CQRS command controller for staff create/update/delete/bulk-deactivate (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess (idempotent, audited).

import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { BulkDeactivateStaffDto } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-dto/admin-hr-staff-management-query.dto';
import { StaffResponseDto } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-dto/admin-hr-staff-management-response.dto';
import {
  CreateStaffDto,
  DecideLeaveRequestDto,
  UpdateStaffDto,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-dto/admin-hr-staff-management-write.dto';
import { HrStaffUnauthenticatedException } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-exceptions/admin-hr-staff-management.exceptions';
import { AdminHrStaffManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-services/admin-hr-staff-management-orchestrator.service';

import type { StaffWire } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-types/admin-hr-staff-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key and Finance boundary on staff mutations. */
@ApiTags('Admin — HR Staff Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/hr/staff')
export class AdminHrStaffManagementCommandController {
  constructor(private readonly orchestrator: AdminHrStaffManagementOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a staff record and multi-branch assignments' })
  @ApiResponse({ status: HttpStatus.CREATED, type: StaffResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate email/employeeCode or idempotency mismatch.' })
  async createStaff(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateStaffDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StaffWire; requestId: string }> {
    if (!actor) throw new HrStaffUnauthenticatedException();
    const result = await this.orchestrator.createStaff(dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('bulk-deactivate')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Bulk-deactivate up to 100 gym staff records' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff deactivated (data: null).' })
  async bulkDeactivateStaff(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: BulkDeactivateStaffDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new HrStaffUnauthenticatedException();
    const result = await this.orchestrator.bulkDeactivateStaff(dto.ids, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Approves or rejects a PENDING trainer/staff leave request atomically (IMP-0066). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('leaves/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Leave request UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Approve or reject a pending staff/trainer leave request' })
  async decideLeaveRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() body: DecideLeaveRequestDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { id: string; status: string }; requestId: string }> {
    if (!actor) throw new HrStaffUnauthenticatedException();
    const result = await this.orchestrator.decideLeaveRequest(id, body?.status, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Staff UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Update staff profile (Finance balances forbidden)' })
  @ApiResponse({ status: HttpStatus.OK, type: StaffResponseDto })
  async updateStaff(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateStaffDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StaffWire; requestId: string }> {
    if (!actor) throw new HrStaffUnauthenticatedException();
    const result = await this.orchestrator.updateStaff(id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Staff UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'Soft-delete a staff member and deactivate branch assignments' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff removed (data: null).' })
  async deleteStaff(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new HrStaffUnauthenticatedException();
    const result = await this.orchestrator.deleteStaff(id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
