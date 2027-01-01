// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/sales/store-{orders,summary} (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  SalesStoreOrdersResponseDto,
  SalesStoreSummaryResponseDto,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-dto/admin-sales-store-sales-response.dto';
import {
  SalesStoreOrdersQueryDto,
  SalesStoreSummaryQueryDto,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-dto/admin-sales-store-sales.dto';
import { SalesStoreUnauthenticatedException } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-exceptions/admin-sales-store-sales.exceptions';
import { AdminSalesStoreSalesQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-services/admin-sales-store-sales-query.service';

import type {
  SalesStoreOrdersResult,
  SalesStoreSummaryResult,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-types/admin-sales-store-sales.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/sales/store-{orders,summary}`. */
@ApiTags('Admin — Sales Store Sales')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/sales')
export class AdminSalesStoreSalesQueryController {
  constructor(private readonly queryService: AdminSalesStoreSalesQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('store-orders')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch paginated retail store orders with batched items (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: SalesStoreOrdersResponseDto })
  async fetchStoreOrders(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SalesStoreOrdersQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SalesStoreOrdersResult | string> {
    if (!actor) throw new SalesStoreUnauthenticatedException();
    const result = await this.queryService.fetchStoreOrders(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('store-summary')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch store sales summary and low-stock products (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: SalesStoreSummaryResponseDto })
  async fetchStoreSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SalesStoreSummaryQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SalesStoreSummaryResult | string> {
    if (!actor) throw new SalesStoreUnauthenticatedException();
    const result = await this.queryService.fetchStoreSummary(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }
}
