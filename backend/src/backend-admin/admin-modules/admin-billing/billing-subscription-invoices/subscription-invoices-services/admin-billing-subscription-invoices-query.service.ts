// RESPONSIBILITY: Read-only query service for SaaS subscription invoice history with tenant-scoped Redis caching and ?format=rag.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository (MASTER_DB) -> Mapper.

import { HttpStatus, Injectable, Logger, NotFoundException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { buildSimpleInvoicePdf } from '@/core/utils/pdf-invoice.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SUB_INVOICES_CACHE_CONFIG,
  SUB_INVOICES_MESSAGES,
  SUB_INVOICES_PAGINATION,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-constants/admin-billing-subscription-invoices.constants';
import { parseInvoiceStatusFilter } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-domain/admin-billing-subscription-invoices.domain';
import {
  SubInvoicesInvalidStatusException,
  SubInvoicesQueryFailedException,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-exceptions/admin-billing-subscription-invoices.exceptions';
import {
  formatInvoicesAsRag,
  mapSubscriptionInvoiceRow,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-mappers/admin-billing-subscription-invoices.mapper';
import { AdminBillingSubscriptionInvoicesReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-repositories/admin-billing-subscription-invoices-read.repository';

import type { ListSubscriptionInvoicesQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-dto/admin-billing-subscription-invoices-query.dto';
import type { SubscriptionInvoicesListResult } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-types/admin-billing-subscription-invoices.types';

/** Read-only service returning tenant-scoped MASTER_DB SaaS invoices strictly for verified JWT `gym_id`. */
@Injectable()
export class AdminBillingSubscriptionInvoicesQueryService {
  private readonly logger = new Logger(AdminBillingSubscriptionInvoicesQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminBillingSubscriptionInvoicesReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async listInvoices(query: ListSubscriptionInvoicesQueryDto): Promise<SubscriptionInvoicesListResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const status = parseInvoiceStatusFilter(query.status);
    const page = query.page ?? SUB_INVOICES_PAGINATION.DEFAULT_PAGE;
    const limit = query.limit ?? SUB_INVOICES_PAGINATION.DEFAULT_LIMIT;

    try {
      const cacheKey = this.redisCache.buildKey(
        SUB_INVOICES_CACHE_CONFIG.NAMESPACE,
        gymId,
        `list:${status ?? 'all'}:${page}:${limit}`,
      );
      const cached = await this.redisCache.get<SubscriptionInvoicesListResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const { rows, total } = await this.readRepo.findInvoices({ gymId, status, page, limit });
        const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
        payload = {
          success: true,
          message: SUB_INVOICES_MESSAGES.LIST_OK,
          data: rows.map(mapSubscriptionInvoiceRow),
          meta: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, SUB_INVOICES_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatInvoicesAsRag(payload.data, payload.meta.total);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof SubInvoicesInvalidStatusException) throw error;
      this.logger.error(`Subscription invoices list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new SubInvoicesQueryFailedException();
    }
  }

  /** Streams a server-generated PDF buffer for one invoice owned by the caller's gym. */
  async getInvoicePdf(invoiceId: string): Promise<{ filename: string; buffer: Buffer }> {
    const gymId = this.tenantContext.getGymId();
    const row = await this.readRepo.findInvoiceById(gymId, invoiceId);
    if (!row) {
      throw new NotFoundException({
        message: 'Subscription invoice was not found.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: 'BILLING.INVOICE.NOT_FOUND',
        statusCode: HttpStatus.NOT_FOUND,
      });
    }
    const safeNo = row.invoice_number.replace(/[^A-Za-z0-9_-]/g, '_');
    const toIso = (v: Date | string | null): string | null => {
      if (!v) return null;
      const d = v instanceof Date ? v : new Date(v);
      return Number.isNaN(d.getTime()) ? null : d.toISOString();
    };
    const buffer = buildSimpleInvoicePdf({
      invoiceNumber: row.invoice_number,
      gymName: row.gym_name?.trim() || 'Smart Gym Tenant',
      planName: row.plan_name?.trim() || 'SaaS Subscription',
      billingCycle: row.billing_cycle ?? 'MONTHLY',
      status: row.status,
      invoiceType: row.invoice_type,
      currency: row.currency,
      subtotalMinor: String(row.subtotal_minor),
      discountMinor: String(row.discount_minor),
      taxMinor: String(row.tax_minor),
      totalMinor: String(row.total_minor),
      issuedAt: toIso(row.issued_at) ?? toIso(row.created_at) ?? new Date().toISOString(),
      dueAt: toIso(row.due_at),
      paidAt: toIso(row.paid_at),
      notes: row.notes,
    });
    return { filename: `invoice-${safeNo}.pdf`, buffer };
  }
}
