// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/gyms/comparison (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { GymsComparisonResponseDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-dto/admin-gyms-comparison-response.dto';
import { GymsComparisonQueryDto } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-dto/admin-gyms-comparison.dto';
import { GymsComparisonUnauthenticatedException } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-exceptions/admin-gyms-comparison.exceptions';
import { AdminGymsComparisonQueryService } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-services/admin-gyms-comparison-query.service';

import type { GymsComparisonResult } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-types/admin-gyms-comparison.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/gyms/comparison`. */
@ApiTags('Admin — Gyms Comparison')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/gyms/comparison')
export class AdminGymsComparisonQueryController {
  constructor(private readonly queryService: AdminGymsComparisonQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch side-by-side branch financial and operational benchmarks (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: GymsComparisonResponseDto })
  async fetchComparisonBranches(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: GymsComparisonQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<GymsComparisonResult | string> {
    if (!actor) throw new GymsComparisonUnauthenticatedException();
    const result = await this.queryService.fetchComparisonBranches(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
