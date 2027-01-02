// RESPONSIBILITY: Exposes CQRS idempotent write endpoints for manual invoice payments and resend queueing (Rules 12, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> Idempotency-Key -> Orchestrator -> ApiSuccess + X-Cache header on replay.

import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SuperadminManualPaymentDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-dto/superadmin-billing-invoices-manual-payment.dto';
import { SuperadminInvoiceUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-exceptions/superadmin-billing-invoices-management.exceptions';
import { SuperadminBillingInvoicesOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-services/superadmin-billing-invoices-orchestrator.service';
import {
  SuperadminBillingRenewalService,
  type RenewalRunSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-services/superadmin-billing-renewal.service';

import type { InvoiceWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

function requireActorId(actor: AuthenticatedActor | undefined): string {
  if (!actor) throw new SuperadminInvoiceUnauthenticatedException();
  return actor.userId;
}

/** Command controller owning POST routes under /api/v1/superadmin/saas-billing/invoices. */
@ApiTags('Superadmin — Billing Invoices')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/saas-billing/invoices')
export class SuperadminBillingInvoicesCommandController {
  constructor(
    private readonly orchestrator: SuperadminBillingInvoicesOrchestratorService,
    private readonly renewalService: SuperadminBillingRenewalService,
  ) {}

  /** Triggers an idempotent renewal invoice generation pass for due auto_renew subscriptions. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('run-renewals')
  @ApiOperation({ summary: 'Generate recurring renewal invoices for due auto-renew subscriptions' })
  async runRenewals(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<{ success: true; message: string; data: RenewalRunSummary; requestId: string }> {
    const actorId = requireActorId(actor);
    const data = await this.renewalService.runRenewals(actorId);
    return {
      success: true,
      message: `Renewal pass completed: ${data.renewed} renewed, ${data.skipped} skipped.`,
      data,
      requestId: getCurrentRequestContext()?.requestId ?? generateUuidV4(),
    };
  }

  /** Static route BEFORE :invoiceId — creates a PAID manual payment invoice idempotently. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @Post('manual-payment')
  @ApiOperation({ summary: 'Record a manual PAID SaaS invoice payment' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Manual payment invoice created.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency mismatch or conflict.' })
  async recordManualPayment(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminManualPaymentDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: InvoiceWireItem; requestId: string }> {
    const result = await this.orchestrator.recordManualPayment(
      requireActorId(actor),
      dto,
      key ?? altKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Queues an invoice resend event via transactional outbox returning data: null. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':invoiceId/resend')
  @ApiOperation({ summary: 'Queue invoice email resend via transactional outbox' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Invoice resend queued.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Invoice not found.' })
  async resendInvoice(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('invoiceId', ParseUUIDPipe) invoiceId: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: null; requestId: string }> {
    const result = await this.orchestrator.resendInvoice(
      requireActorId(actor),
      invoiceId,
      key ?? altKey,
    );
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
