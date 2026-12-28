// RESPONSIBILITY: Thin command HTTP controller owning idempotent staff create/update/soft-delete (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<T>.

import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  StaffDeleteResponseDto,
  StaffResponseDto,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-dto/manager-staff-directory-response.dto';
import {
  CreateStaffDto,
  UpdateStaffDto,
} from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-dto/manager-staff-directory-write.dto';
import { StaffDirUnauthenticatedException } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-exceptions/manager-staff-directory.exceptions';
import { ManagerStaffDirectoryOrchestratorService } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-services/manager-staff-directory-orchestrator.service';

import type { StaffWire } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-types/manager-staff-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 3 staff mutations. */
@ApiTags('Manager — Staff Directory')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/hr')
export class ManagerStaffDirectoryCommandController {
  constructor(private readonly orchestrator: ManagerStaffDirectoryOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('staff')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a branch staff member' })
  @ApiResponse({ status: HttpStatus.CREATED, type: StaffResponseDto })
  async createStaff(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateStaffDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StaffWire; requestId: string }> {
    if (!actor) throw new StaffDirUnauthenticatedException();
    const result = await this.orchestrator.createStaff(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('staff/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Update a branch staff member' })
  @ApiResponse({ status: HttpStatus.OK, type: StaffResponseDto })
  async updateStaff(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateStaffDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StaffWire; requestId: string }> {
    if (!actor) throw new StaffDirUnauthenticatedException();
    const result = await this.orchestrator.updateStaff(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete('staff/:id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Soft-delete a branch staff member' })
  @ApiResponse({ status: HttpStatus.OK, type: StaffDeleteResponseDto })
  async deleteStaff(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: { id: string }; requestId: string }> {
    if (!actor) throw new StaffDirUnauthenticatedException();
    const result = await this.orchestrator.deleteStaff(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
