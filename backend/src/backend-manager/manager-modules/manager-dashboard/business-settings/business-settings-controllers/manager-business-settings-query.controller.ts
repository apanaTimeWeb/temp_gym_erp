// RESPONSIBILITY: Thin read-only HTTP controller for GET /api/v1/manager/settings with RAG projection (Rules 9, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess<ManagerAllSettingsWire> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { BusinessSettingsFormatQueryDto } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-dto/manager-business-settings-query.dto';
import { ManagerAllSettingsResponseDto } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-dto/manager-business-settings-response.dto';
import { BusinessSettingsUnauthenticatedException } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-exceptions/manager-business-settings.exceptions';
import { mapBusinessSettingsToRag } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-mappers/manager-business-settings-rag.mapper';
import { ManagerBusinessSettingsQueryService } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-services/manager-business-settings-query.service';

import type { ManagerAllSettingsWire } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning GET /api/v1/manager/settings 1:1. */
@ApiTags('Manager — Business Settings')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/settings')
export class ManagerBusinessSettingsQueryController {
  constructor(private readonly queryService: ManagerBusinessSettingsQueryService) {}

  /** Fetches complete gym business settings (`?format=rag`). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<ManagerAllSettingsWire>(mapBusinessSettingsToRag)
  @Get()
  @ApiOperation({ summary: 'Fetch manager business settings for caller gym' })
  @ApiResponse({ status: HttpStatus.OK, type: ManagerAllSettingsResponseDto })
  async fetchSettings(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: BusinessSettingsFormatQueryDto,
  ): Promise<ManagerAllSettingsWire> {
    if (!actor) throw new BusinessSettingsUnauthenticatedException();
    return this.queryService.getSettings();
  }
}
