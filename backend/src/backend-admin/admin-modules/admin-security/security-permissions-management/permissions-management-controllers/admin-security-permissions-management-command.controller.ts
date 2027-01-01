// RESPONSIBILITY: Thin CQRS write controller for per-staff permission override mutations and resets (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess (idempotent, audited).

import { Body, Controller, Headers, HttpCode, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  StaffOverrideResponseDto,
  UpdateStaffPermissionDto,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-dto/admin-security-permissions-management.dto';
import { AdminPermissionsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-exceptions/admin-security-permissions-management.exceptions';
import { AdminSecurityPermissionsManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-services/admin-security-permissions-management-orchestrator.service';

import type { StaffOverrideWire } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-types/admin-security-permissions-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key, self-mod ban, and 19-key allowlist. */
@ApiTags('Admin — Security Permissions')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/permissions')
export class AdminSecurityPermissionsManagementCommandController {
  constructor(private readonly orchestrator: AdminSecurityPermissionsManagementOrchestratorService) {}

  /** Updates one staff member's permission override idempotently (self-mod & superadmin blocked). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':staffId')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key.' })
  @ApiParam({ name: 'staffId', description: 'Target staff UUID inside the authenticated gym.' })
  @ApiOperation({ summary: 'Toggle a single permission override for a gym staff member' })
  @ApiResponse({ status: HttpStatus.OK, type: StaffOverrideResponseDto, description: 'Permission updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid staffId or unsupported permission key.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Self-modification or protected role denied.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Staff member not found for this gym.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key conflict or request in progress.' })
  async updateStaffPermission(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('staffId') staffId: string,
    @Body() dto: UpdateStaffPermissionDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StaffOverrideWire; requestId: string }> {
    if (!actor) {
      throw new AdminPermissionsUnauthenticatedException();
    }
    const result = await this.orchestrator.updateStaffPermission(
      staffId,
      dto,
      idempotencyKey ?? altIdempotencyKey,
    );
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }

  /** Resets all custom permission overrides for one staff member back to role defaults. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':staffId/reset')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key.' })
  @ApiParam({ name: 'staffId', description: 'Target staff UUID inside the authenticated gym.' })
  @ApiOperation({ summary: 'Reset all custom permission overrides for a staff member' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Overrides cleared (data: null).' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid staffId.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Self-modification or protected role denied.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Staff member not found for this gym.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key conflict or request in progress.' })
  async resetToDefaults(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('staffId') staffId: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) {
      throw new AdminPermissionsUnauthenticatedException();
    }
    const result = await this.orchestrator.resetToDefaults(
      staffId,
      idempotencyKey ?? altIdempotencyKey,
    );
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }
}
