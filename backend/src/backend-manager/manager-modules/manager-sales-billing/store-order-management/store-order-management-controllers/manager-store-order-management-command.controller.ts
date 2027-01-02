// RESPONSIBILITY: Thin command controller exposing atomic store order cancel and return/restock endpoints (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> LifecycleService -> ApiSuccess<StoreOrderLifecycleResult>.

import { Body, Controller, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { StoreOrderReasonDto } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-dto/manager-store-order-management-lifecycle.dto';
import { StoreOrderUnauthenticatedException } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-exceptions/manager-store-order-management.exceptions';
import {
  ManagerStoreOrderManagementLifecycleService,
  type StoreOrderLifecycleResult,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-services/manager-store-order-management-lifecycle.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning POST /cancel and POST /return under /api/v1/manager/store/orders. */
@ApiTags('Manager — Store Order Management')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/store/orders')
export class ManagerStoreOrderManagementCommandController {
  constructor(private readonly lifecycleService: ManagerStoreOrderManagementLifecycleService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':id/cancel')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Cancel a PAID store order, restock inventory, and reverse ledger entries' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Order cancelled and stock restocked.' })
  async cancelOrder(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: StoreOrderReasonDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StoreOrderLifecycleResult; requestId: string }> {
    if (!actor) throw new StoreOrderUnauthenticatedException();
    const result = await this.lifecycleService.cancelOrder(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':id/return')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Return & refund a PAID store order, restock inventory, and reverse ledger entries' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Order returned, refunded, and stock restocked.' })
  async returnOrder(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: StoreOrderReasonDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StoreOrderLifecycleResult; requestId: string }> {
    if (!actor) throw new StoreOrderUnauthenticatedException();
    const result = await this.lifecycleService.returnOrder(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
