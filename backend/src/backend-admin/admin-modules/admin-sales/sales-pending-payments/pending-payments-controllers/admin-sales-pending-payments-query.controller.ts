// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/sales/pending-payments (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SalesPendingResponseDto } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-dto/admin-sales-pending-payments-response.dto';
import { SalesPendingQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-dto/admin-sales-pending-payments.dto';
import { SalesPendingUnauthenticatedException } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-exceptions/admin-sales-pending-payments.exceptions';
import { AdminSalesPendingPaymentsQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-services/admin-sales-pending-payments-query.service';

import type { SalesPendingResult } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-types/admin-sales-pending-payments.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/sales/pending-payments`. */
@ApiTags('Admin — Sales Pending Payments')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/sales')
export class AdminSalesPendingPaymentsQueryController {
  constructor(private readonly queryService: AdminSalesPendingPaymentsQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('pending-payments')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch paginated, PII-masked pending dues and overdue days (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: SalesPendingResponseDto })
  async fetchPendingPayments(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SalesPendingQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SalesPendingResult | string> {
    if (!actor) throw new SalesPendingUnauthenticatedException();
    const result = await this.queryService.fetchPendingPayments(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
