// RESPONSIBILITY: Thin command controller for setDefaultPaymentMethod & removePaymentMethod with UUIDv4 Idempotency-Key (Rules 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> CommandController -> Orchestrator -> ApiSuccess(data: null).

import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AddPaymentMethodDto,
  PaymentMethodIdDto,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-dto/admin-billing-subscription-payment-methods-write.dto';
import { PaymentMethodsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-exceptions/admin-billing-subscription-payment-methods.exceptions';
import { AdminBillingSubscriptionPaymentMethodsOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-services/admin-billing-subscription-payment-methods-orchestrator.service';

import type { PaymentMethodWire } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-types/admin-billing-subscription-payment-methods.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller owning strictly `POST /setDefaultPaymentMethod` and `DELETE /removePaymentMethod`. */
@ApiTags('Admin — Billing Subscription Payment Methods')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/subscriptions')
export class AdminBillingSubscriptionPaymentMethodsCommandController {
  constructor(
    private readonly orchestrator: AdminBillingSubscriptionPaymentMethodsOrchestratorService,
  ) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('addPaymentMethod')
  @HttpCode(HttpStatus.CREATED)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Register a PCI-safe tokenized payment method for this gym' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Payment method added.' })
  async addPaymentMethod(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: AddPaymentMethodDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PaymentMethodWire; requestId: string }> {
    if (!actor) throw new PaymentMethodsUnauthenticatedException();
    const result = await this.orchestrator.addPaymentMethod(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('setDefaultPaymentMethod')
  @HttpCode(HttpStatus.OK)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Atomically promote a saved payment method as gym default' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Default payment method updated (data: null).' })
  async setDefaultPaymentMethod(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: PaymentMethodIdDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new PaymentMethodsUnauthenticatedException();
    const result = await this.orchestrator.setDefaultPaymentMethod(actor, dto.id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete('removePaymentMethod')
  @HttpCode(HttpStatus.OK)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Soft-delete a non-default payment method (409 if active default)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Payment method removed (data: null).' })
  async removePaymentMethod(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: PaymentMethodIdDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    if (!actor) throw new PaymentMethodsUnauthenticatedException();
    const result = await this.orchestrator.removePaymentMethod(actor, dto.id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
