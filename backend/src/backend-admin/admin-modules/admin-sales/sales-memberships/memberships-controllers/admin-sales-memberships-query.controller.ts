// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/sales/all-memberships (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SalesMembershipsResponseDto } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-dto/admin-sales-memberships-response.dto';
import { SalesMembershipsQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-dto/admin-sales-memberships.dto';
import { SalesMembershipsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-exceptions/admin-sales-memberships.exceptions';
import { AdminSalesMembershipsQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-services/admin-sales-memberships-query.service';

import type { SalesMembershipsResult } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-types/admin-sales-memberships.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/sales/all-memberships`. */
@ApiTags('Admin — Sales Memberships')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/sales')
export class AdminSalesMembershipsQueryController {
  constructor(private readonly queryService: AdminSalesMembershipsQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('all-memberships')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch paginated, expiry-classified, PII-masked sales memberships (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: SalesMembershipsResponseDto })
  async fetchAllMemberships(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SalesMembershipsQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SalesMembershipsResult | string> {
    if (!actor) throw new SalesMembershipsUnauthenticatedException();
    const result = await this.queryService.fetchAllMemberships(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
