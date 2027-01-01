// RESPONSIBILITY: Thin read-only HTTP controller for Admin Permissions GET endpoints with RAG projection (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, Header, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AdminPermissionsQueryDto,
  RolePermissionsResponseDto,
  StaffOverrideResponseDto,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-dto/admin-security-permissions-management.dto';
import { AdminPermissionsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-exceptions/admin-security-permissions-management.exceptions';
import {
  mapRolePermissionsToRag,
  mapStaffOverridesToRag,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-mappers/admin-security-permissions-management-rag.mapper';
import { AdminSecurityPermissionsManagementQueryService } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-services/admin-security-permissions-management-query.service';

import type {
  RolePermissionsWire,
  StaffOverrideWire,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-types/admin-security-permissions-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only CQRS-lite query controller for `admin-security/security-permissions-management`. */
@ApiTags('Admin — Security Permissions')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/permissions')
export class AdminSecurityPermissionsManagementQueryController {
  constructor(private readonly queryService: AdminSecurityPermissionsManagementQueryService) {}

  /** Loads baseline role permission matrices merged with tenant-level role overrides (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<readonly RolePermissionsWire[]>(mapRolePermissionsToRag)
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'List tenant role default permission matrices' })
  @ApiResponse({ status: HttpStatus.OK, type: [RolePermissionsResponseDto], description: 'Role defaults loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'ADMIN role and verified gym context required.' })
  async fetchPermissions(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: AdminPermissionsQueryDto,
  ): Promise<RolePermissionsWire[]> {
    if (!actor) {
      throw new AdminPermissionsUnauthenticatedException();
    }
    return this.queryService.fetchPermissions();
  }

  /** Loads per-staff custom permission overrides scoped to the authenticated gym (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<readonly StaffOverrideWire[]>(mapStaffOverridesToRag)
  @Get('overrides')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'List per-staff permission overrides for the authenticated gym' })
  @ApiResponse({ status: HttpStatus.OK, type: [StaffOverrideResponseDto], description: 'Staff overrides loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'ADMIN role and verified gym context required.' })
  async fetchOverrides(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: AdminPermissionsQueryDto,
  ): Promise<StaffOverrideWire[]> {
    if (!actor) {
      throw new AdminPermissionsUnauthenticatedException();
    }
    return this.queryService.fetchOverrides();
  }
}
