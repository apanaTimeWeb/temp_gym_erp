// RESPONSIBILITY: Thin read-only HTTP controller for Admin Settings GET endpoints with RAG projection (Rules 9, 12, 48, 83, 116, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess<T> or text/markdown.

import { Controller, Get, Header, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminSettingsQueryDto } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-dto/admin-settings-management-request.dto';
import {
  AdminSettingsResponseDto,
  AdminSettingsRolesReferenceResponseDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-dto/admin-settings-management-response.dto';
import { AdminSettingsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-exceptions/admin-settings-management.exceptions';
import {
  mapRolesReferenceToRag,
  mapSettingsToRag,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-mappers/admin-settings-management-rag.mapper';
import { AdminSettingsManagementQueryService } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-services/admin-settings-management-query.service';

import type {
  AdminSettingsPayload,
  SettingsRolePermissionReferenceWire,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only CQRS-lite query controller for `admin-settings/settings-management`. */
@ApiTags('Admin — Settings Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/settings')
export class AdminSettingsManagementQueryController {
  constructor(private readonly queryService: AdminSettingsManagementQueryService) {}

  /** Loads the 6-section gym settings aggregate with secret fields masked (supports `?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AdminSettingsPayload>(mapSettingsToRag)
  @Get('fetchSettings')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch gym settings across all 6 configuration sections (secrets masked)' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsResponseDto, description: 'Settings loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'ADMIN role and verified gym context required.' })
  async fetchSettings(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: AdminSettingsQueryDto,
  ): Promise<AdminSettingsPayload> {
    if (!actor) {
      throw new AdminSettingsUnauthenticatedException();
    }
    return this.queryService.fetchSettings();
  }

  /** Loads read-only role permission defaults and tenant overrides (supports `?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<SettingsRolePermissionReferenceWire>(mapRolesReferenceToRag)
  @Get('roles-permissions')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch read-only role permission defaults and tenant overrides' })
  @ApiResponse({
    status: HttpStatus.OK,
    type: AdminSettingsRolesReferenceResponseDto,
    description: 'Role permissions reference loaded.',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'ADMIN role and verified gym context required.' })
  async fetchRolesPermissions(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: AdminSettingsQueryDto,
  ): Promise<SettingsRolePermissionReferenceWire> {
    if (!actor) {
      throw new AdminSettingsUnauthenticatedException();
    }
    return this.queryService.fetchRolesPermissions();
  }
}
