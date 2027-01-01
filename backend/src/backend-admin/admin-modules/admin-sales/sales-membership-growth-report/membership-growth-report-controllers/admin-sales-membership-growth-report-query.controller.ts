// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/reports/members{,/branch-references} (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  MemGrowthBranchRefsResponseDto,
  MemGrowthReportResponseDto,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-dto/admin-sales-membership-growth-report-response.dto';
import {
  MemGrowthBranchRefQueryDto,
  MemGrowthReportQueryDto,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-dto/admin-sales-membership-growth-report.dto';
import { MemGrowthUnauthenticatedException } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-exceptions/admin-sales-membership-growth-report.exceptions';
import { AdminSalesMembershipGrowthReportQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-services/admin-sales-membership-growth-report-query.service';

import type {
  MemGrowthBranchRefsResult,
  MemGrowthReportResult,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-types/admin-sales-membership-growth-report.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/reports/members{,/branch-references}`. */
@ApiTags('Admin — Sales Membership Growth Report')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/reports/members')
export class AdminSalesMembershipGrowthReportQueryController {
  constructor(private readonly queryService: AdminSalesMembershipGrowthReportQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch membership growth report by branch (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: MemGrowthReportResponseDto })
  async fetchMembershipReport(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: MemGrowthReportQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MemGrowthReportResult | string> {
    if (!actor) throw new MemGrowthUnauthenticatedException();
    const result = await this.queryService.fetchMembershipReport(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('branch-references')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch tenant branch references ({ items }) for membership growth report filter' })
  @ApiResponse({ status: HttpStatus.OK, type: MemGrowthBranchRefsResponseDto })
  async listBranchReferences(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: MemGrowthBranchRefQueryDto,
  ): Promise<MemGrowthBranchRefsResult> {
    if (!actor) throw new MemGrowthUnauthenticatedException();
    return this.queryService.listBranchReferences();
  }
}
