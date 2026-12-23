// RESPONSIBILITY: Orchestrates read-only invoice listing, tenant picker, CSV S3 export, PDF S3 download URL, and recovery center (Rules 7, 65, 94, 113, 122).
// FLOW: QueryController -> QueryService -> ReadRepository / RecoveryReadRepository / S3StorageService -> Wire payloads.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { S3StorageService } from '@/infrastructure/storage/s3-storage.service';

import { normalizeInvoiceFilters } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-domain/superadmin-billing-invoices-management.domain';
import {
  SuperadminInvoiceNotFoundException,
  SuperadminInvoicePdfNotAvailableException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-exceptions/superadmin-billing-invoices-management.exceptions';
import {
  buildInvoicesCsvBuffer,
  mapInvoiceRowToWire,
  mapTenantRowToWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-mappers/superadmin-billing-invoices-management.mapper';
import { mapRecoveryCenterToWire } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-mappers/superadmin-billing-invoices-recovery.mapper';
import { SuperadminBillingInvoicesReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/superadmin-billing-invoices-read.repository';
import { SuperadminBillingInvoicesRecoveryReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/superadmin-billing-invoices-recovery-read.repository';

import type { SuperadminInvoicesListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-dto/superadmin-billing-invoices-list-query.dto';
import type {
  InvoiceDownloadUrlWirePayload,
  InvoiceRecoveryCenterWirePayload,
  InvoiceTenantOptionWireItem,
  InvoiceWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Read-side CQRS service for billing-invoices-management. */
@Injectable()
export class SuperadminBillingInvoicesQueryService {
  constructor(
    private readonly readRepo: SuperadminBillingInvoicesReadRepository,
    private readonly recoveryReadRepo: SuperadminBillingInvoicesRecoveryReadRepository,
    private readonly storage: S3StorageService,
  ) {}

  /** Returns filtered, paginated non-void invoices with canonical PaginationMeta. */
  async listInvoices(
    query: SuperadminInvoicesListQueryDto,
  ): Promise<{ data: InvoiceWireItem[]; meta: PaginationMeta; message: string }> {
    const filters = normalizeInvoiceFilters({
      search: query.search,
      status: query.status,
      range: query.range,
      startDate: query.startDate,
      endDate: query.endDate,
    });
    const { rows, total } = await this.readRepo.listInvoices(filters, query.page, query.limit);
    return {
      data: rows.map(mapInvoiceRowToWire),
      meta: buildPaginationMeta(total, query.page, query.limit),
      message: 'Invoices loaded.',
    };
  }

  /** Returns minimal non-PII tenant selector options from MASTER_DB.platform_gyms. */
  async listTenants(): Promise<InvoiceTenantOptionWireItem[]> {
    const rows = await this.readRepo.listTenants();
    return rows.map(mapTenantRowToWire);
  }

  /** Generates a formula-safe CSV from real filtered rows, uploads to private S3, and returns a short-lived signed URL. */
  async exportInvoicesCsv(
    query: SuperadminInvoicesListQueryDto,
  ): Promise<InvoiceDownloadUrlWirePayload> {
    const filters = normalizeInvoiceFilters({
      search: query.search,
      status: query.status,
      range: query.range,
      startDate: query.startDate,
      endDate: query.endDate,
    });
    const rows = await this.readRepo.listForExport(filters);
    const csvBuffer = buildInvoicesCsvBuffer(rows);
    const objectKey = `exports/invoices/${generateUuidV4()}.csv`;
    await this.storage.putBuffer(objectKey, csvBuffer, 'text/csv; charset=utf-8');
    const downloadUrl = await this.storage.createPresignedDownloadUrl(objectKey);
    return { downloadUrl };
  }

  /** Issues a short-lived pre-signed download URL when an invoice PDF exists in private S3 (else honest 404). */
  async getInvoiceDownloadUrl(invoiceId: string): Promise<InvoiceDownloadUrlWirePayload> {
    const row = await this.readRepo.findById(invoiceId);
    if (!row) throw new SuperadminInvoiceNotFoundException();
    const objectKey = row.pdf_object_key?.trim();
    if (!objectKey) throw new SuperadminInvoicePdfNotAvailableException();
    const downloadUrl = await this.storage.createPresignedDownloadUrl(objectKey);
    return { downloadUrl };
  }

  /** Computes currency-safe recovery-center summary, overdue list, voided reconciliation, and policy. */
  async getRecoveryCenter(): Promise<InvoiceRecoveryCenterWirePayload> {
    const [summary, recoveryRows, reconciliationRows, policyRow] = await Promise.all([
      this.recoveryReadRepo.fetchSummary(),
      this.recoveryReadRepo.fetchRecoveryRows(),
      this.recoveryReadRepo.fetchReconciliationRows(),
      this.recoveryReadRepo.fetchPolicySetting(),
    ]);
    return mapRecoveryCenterToWire({
      summary,
      recoveryRows,
      reconciliationRows,
      policyRow,
    });
  }
}
