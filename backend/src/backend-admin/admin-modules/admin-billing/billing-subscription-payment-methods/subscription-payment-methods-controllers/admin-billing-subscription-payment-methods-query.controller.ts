// RESPONSIBILITY: Thin read-only HTTP controller for fetchPaymentMethods with PCI-safe RAG projection (Rules 9, 12, 35, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess<PaymentMethodWire[]> or text/markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { AdminPaymentMethodsFormatQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-dto/admin-billing-subscription-payment-methods-query.dto';
import { PaymentMethodResponseDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-dto/admin-billing-subscription-payment-methods-response.dto';
import { PaymentMethodsUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-exceptions/admin-billing-subscription-payment-methods.exceptions';
import { mapPaymentMethodsToRag } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-mappers/admin-billing-subscription-payment-methods-rag.mapper';
import { AdminBillingSubscriptionPaymentMethodsQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-services/admin-billing-subscription-payment-methods-query.service';

import type { PaymentMethodWire } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-types/admin-billing-subscription-payment-methods.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning strictly `GET /api/v1/admin/subscriptions/fetchPaymentMethods`. */
@ApiTags('Admin — Billing Subscription Payment Methods')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/subscriptions')
export class AdminBillingSubscriptionPaymentMethodsQueryController {
  constructor(
    private readonly queryService: AdminBillingSubscriptionPaymentMethodsQueryService,
  ) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PaymentMethodWire[]>(mapPaymentMethodsToRag)
  @Get('fetchPaymentMethods')
  @ApiOperation({ summary: 'List active tokenized payment methods for authenticated gym' })
  @ApiResponse({ status: HttpStatus.OK, type: [PaymentMethodResponseDto] })
  async fetchPaymentMethods(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: AdminPaymentMethodsFormatQueryDto,
  ): Promise<PaymentMethodWire[]> {
    if (!actor) throw new PaymentMethodsUnauthenticatedException();
    return this.queryService.fetchPaymentMethods();
  }
}
