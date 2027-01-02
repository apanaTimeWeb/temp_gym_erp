// RESPONSIBILITY: Thin command HTTP controller owning POST /api/v1/manager/store/orders (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<StorePosOrderWire>.

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { StorePosOrderResponseDto } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-dto/manager-store-point-of-sale-response.dto';
import {
  CreateStorePosOrderDto,
  ValidateStorePosCouponDto,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-dto/manager-store-point-of-sale-write.dto';
import { StorePosUnauthenticatedException } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-exceptions/manager-store-point-of-sale.exceptions';
import {
  ManagerStorePointOfSaleLedgerCouponService,
  type ValidatedCouponResult,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-services/manager-store-point-of-sale-ledger-coupon.service';
import { ManagerStorePointOfSaleOrchestratorService } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-services/manager-store-point-of-sale-orchestrator.service';

import type { StorePosOrderWire } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-types/manager-store-point-of-sale.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning POST /api/v1/manager/store/orders with mandatory UUIDv4 Idempotency-Key. */
@ApiTags('Manager — Store Point of Sale')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/store')
export class ManagerStorePointOfSaleCommandController {
  constructor(
    private readonly orchestrator: ManagerStorePointOfSaleOrchestratorService,
    private readonly ledgerCoupon: ManagerStorePointOfSaleLedgerCouponService,
  ) {}

  /** Server-side 4-predicate coupon validation for POS checkout UI (re-verified under FOR UPDATE on submit). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('validate-coupon')
  @ApiOperation({ summary: 'Validate a promo coupon against live TENANT_DB.coupons (4-predicate guard)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Coupon validated with exact minor-unit discount.' })
  async validateCoupon(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: ValidateStorePosCouponDto,
  ): Promise<ValidatedCouponResult> {
    if (!actor) throw new StorePosUnauthenticatedException();
    return this.ledgerCoupon.validateCoupon(dto.code, dto.subtotalMinor);
  }

  /** Places an atomic branch POS order (server-side pricing, stock decrement, outbox event, audit log). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('orders')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a store point-of-sale order' })
  @ApiResponse({ status: HttpStatus.CREATED, type: StorePosOrderResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Product unavailable in caller branch.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Insufficient stock or idempotency payload mismatch.' })
  async createOrder(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateStorePosOrderDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: StorePosOrderWire; requestId: string }> {
    if (!actor) throw new StorePosUnauthenticatedException();
    const result = await this.orchestrator.placeOrder(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
