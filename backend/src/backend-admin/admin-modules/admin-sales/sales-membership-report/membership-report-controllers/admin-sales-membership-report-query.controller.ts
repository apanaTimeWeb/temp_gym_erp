// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/sales/membership-report (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SalesMemReportResponseDto } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-dto/admin-sales-membership-report-response.dto';
import { SalesMemReportQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-dto/admin-sales-membership-report.dto';
import { SalesMemReportUnauthenticatedException } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-exceptions/admin-sales-membership-report.exceptions';
import { AdminSalesMembershipReportQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-services/admin-sales-membership-report-query.service';

import type { SalesMemReportResult } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-types/admin-sales-membership-report.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/sales/membership-report`. */
@ApiTags('Admin — Sales Membership Report')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/sales')
export class AdminSalesMembershipReportQueryController {
  constructor(private readonly queryService: AdminSalesMembershipReportQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('membership-report')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch per-plan membership receivables, receipts, renewals, and refund totals (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: SalesMemReportResponseDto })
  async fetchMembershipReport(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SalesMemReportQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SalesMemReportResult | string> {
    if (!actor) throw new SalesMemReportUnauthenticatedException();
    const result = await this.queryService.fetchMembershipReport(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
