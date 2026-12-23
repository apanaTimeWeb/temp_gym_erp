// RESPONSIBILITY: Exposes CQRS read endpoints for SaaS invoices matching FE url_config.ts 1:1 (Rules 12, 48, 83, 94, 117).
// FLOW: JwtAuthGuard + RolesGuard(SUPERADMIN) -> static routes before :invoiceId -> QueryService -> ResponseInterceptor.

import { Controller, Get, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminInvoicesListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-dto/superadmin-billing-invoices-list-query.dto';
import { SuperadminInvoiceUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-exceptions/superadmin-billing-invoices-management.exceptions';
import { mapInvoicesToRag } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-mappers/superadmin-billing-invoices-management-rag.mapper';
import { SuperadminBillingInvoicesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-services/superadmin-billing-invoices-query.service';

import type {
  InvoiceDownloadUrlWirePayload,
  InvoiceRecoveryCenterWirePayload,
  InvoiceTenantOptionWireItem,
  InvoiceWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning all GET routes under /api/v1/superadmin/saas-billing/invoices. */
@ApiTags('Superadmin — Billing Invoices')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/saas-billing/invoices')
export class SuperadminBillingInvoicesQueryController {
  constructor(private readonly queryService: SuperadminBillingInvoicesQueryService) {}

  /** Returns filtered paginated non-void SaaS invoices (supports ?format=rag). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<InvoiceWireItem[]>(mapInvoicesToRag)
  @Get()
  @ApiOperation({ summary: 'List SaaS invoices with search, status, and date filters' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Invoices loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'SUPERADMIN role required.' })
  async listInvoices(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminInvoicesListQueryDto,
  ): Promise<{ data: InvoiceWireItem[]; meta: PaginationMeta; message: string }> {
    if (!actor) throw new SuperadminInvoiceUnauthenticatedException();
    return this.queryService.listInvoices(query);
  }

  /** Static route BEFORE :invoiceId — lists minimal non-PII gym options for payment logging. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('tenants')
  @ApiOperation({ summary: 'List active gym tenant options for manual payment modal' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant options loaded.' })
  async listTenants(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<InvoiceTenantOptionWireItem[]> {
    if (!actor) throw new SuperadminInvoiceUnauthenticatedException();
    return this.queryService.listTenants();
  }

  /** Static route BEFORE :invoiceId — exports formula-safe CSV to private S3 and returns signed URL. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('export')
  @ApiOperation({
    summary: 'Export filtered invoices CSV to private storage and return signed URL',
  })
  @ApiResponse({ status: HttpStatus.OK, description: 'Export URL issued.' })
  async exportInvoices(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: SuperadminInvoicesListQueryDto,
  ): Promise<InvoiceDownloadUrlWirePayload> {
    if (!actor) throw new SuperadminInvoiceUnauthenticatedException();
    return this.queryService.exportInvoicesCsv(query);
  }

  /** Static route BEFORE :invoiceId — returns currency-safe recovery center projection. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('recovery-center')
  @ApiOperation({ summary: 'Get failed/overdue invoice recovery center summary and rows' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Recovery center loaded.' })
  async getRecoveryCenter(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<InvoiceRecoveryCenterWirePayload> {
    if (!actor) throw new SuperadminInvoiceUnauthenticatedException();
    return this.queryService.getRecoveryCenter();
  }

  /** Issues a short-lived pre-signed S3 download URL when PDF exists (else honest 404). */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get(':invoiceId/download')
  @ApiOperation({ summary: 'Get pre-signed PDF download URL for one invoice' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Signed PDF URL issued.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Invoice or PDF missing.' })
  async downloadInvoice(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('invoiceId', ParseUUIDPipe) invoiceId: string,
  ): Promise<InvoiceDownloadUrlWirePayload> {
    if (!actor) throw new SuperadminInvoiceUnauthenticatedException();
    return this.queryService.getInvoiceDownloadUrl(invoiceId);
  }
}
