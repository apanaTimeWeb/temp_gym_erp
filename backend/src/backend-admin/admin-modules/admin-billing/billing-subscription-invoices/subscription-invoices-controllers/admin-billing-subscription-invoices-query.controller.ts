// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/subscriptions/fetchInvoices (Rules 12, 48, 83, 94, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Param, ParseUUIDPipe, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { ListSubscriptionInvoicesQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-dto/admin-billing-subscription-invoices-query.dto';
import { SubscriptionInvoiceResponseDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-dto/admin-billing-subscription-invoices-response.dto';
import { SubInvoicesUnauthenticatedException } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-exceptions/admin-billing-subscription-invoices.exceptions';
import { AdminBillingSubscriptionInvoicesQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-services/admin-billing-subscription-invoices-query.service';

import type { SubscriptionInvoicesListResult } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-types/admin-billing-subscription-invoices.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Query controller owning strictly `GET /api/v1/admin/subscriptions/fetchInvoices`. */
@ApiTags('Admin — Subscription Invoices')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/subscriptions')
export class AdminBillingSubscriptionInvoicesQueryController {
  constructor(private readonly queryService: AdminBillingSubscriptionInvoicesQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('fetchInvoices')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch paginated SaaS subscription invoices for caller gym (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: [SubscriptionInvoiceResponseDto] })
  async fetchInvoices(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ListSubscriptionInvoicesQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SubscriptionInvoicesListResult | string> {
    if (!actor) throw new SubInvoicesUnauthenticatedException();
    const result = await this.queryService.listInvoices(query);
    if (query.format === 'rag') res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return result;
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('invoices/:id/pdf')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Download printable PDF copy of a gym-owned SaaS invoice' })
  async downloadInvoicePdf(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ): Promise<void> {
    if (!actor) throw new SubInvoicesUnauthenticatedException();
    const { filename, buffer } = await this.queryService.getInvoicePdf(id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(buffer.length));
    res.status(HttpStatus.OK).send(buffer);
  }
}
