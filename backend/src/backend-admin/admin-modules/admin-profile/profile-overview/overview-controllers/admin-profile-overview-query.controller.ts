// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/adminProfile/fetchProfile (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or masked text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminProfileResponseDto } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-dto/admin-profile-overview-response.dto';
import { AdminProfileQueryDto } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-dto/admin-profile-overview.dto';
import { AdminProfileUnauthenticatedException } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-exceptions/admin-profile-overview.exceptions';
import { AdminProfileOverviewQueryService } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-services/admin-profile-overview-query.service';

import type { AdminProfileResult } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-types/admin-profile-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/adminProfile/fetchProfile`. */
@ApiTags('Admin — Profile Overview')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/adminProfile')
export class AdminProfileOverviewQueryController {
  constructor(private readonly queryService: AdminProfileOverviewQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('fetchProfile')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch authenticated admin profile (supports masked ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminProfileResponseDto })
  async fetchProfile(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AdminProfileQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AdminProfileResult | string> {
    if (!actor) throw new AdminProfileUnauthenticatedException();
    const result = await this.queryService.fetchProfile(actor.userId, query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
