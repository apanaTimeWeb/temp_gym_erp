// RESPONSIBILITY: Coordinates durable idempotent manual-payment creation and resend queueing inside single-DB UnitOfWork (Rules 8B, 30, 103, 122).
// FLOW: CommandController -> IdempotencyService.executeOnce -> UnitOfWork -> WriteRepository -> ApiSuccess envelope.

import { HttpStatus, Injectable } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_INVOICES_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-constants/superadmin-billing-invoices-management.constants';
import {
  convertMajorToMinorUnits,
  isValidCalendarDate,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-domain/superadmin-billing-invoices-management.domain';
import { SuperadminInvoiceInvalidPayloadException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-exceptions/superadmin-billing-invoices-management.exceptions';
import { mapInvoiceRowToWire } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-mappers/superadmin-billing-invoices-management.mapper';
import { SuperadminBillingInvoicesWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/superadmin-billing-invoices-write.repository';

import type { SuperadminManualPaymentDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-dto/superadmin-billing-invoices-manual-payment.dto';
import type { InvoiceWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';
import type { IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

type InvoiceSuccessEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

/** Write-side CQRS orchestrator enforcing UUIDv4 idempotency and single-DB transactions. */
@Injectable()
export class SuperadminBillingInvoicesOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: SuperadminBillingInvoicesWriteRepository,
  ) {}

  /** Records a manual PAID invoice in exact BIGINT minor units idempotently (201 Created). */
  async recordManualPayment(
    actorId: string,
    dto: SuperadminManualPaymentDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<InvoiceSuccessEnvelope<InvoiceWireItem>>> {
    const ds = await this.masterDb.getDataSource();
    const currency = (dto.currency ?? SUPERADMIN_INVOICES_LIMITS.DEFAULT_CURRENCY).toUpperCase();
    const trimmedRef = dto.referenceNumber?.trim() || undefined;
    if (dto.paymentMethod === 'BANK_TRANSFER' && !trimmedRef) {
      throw new SuperadminInvoiceInvalidPayloadException(
        'Reference/UTR number is required for bank transfer payments.',
      );
    }
    const amountMinor = convertMajorToMinorUnits(dto.amount, currency);
    const paymentDate = this.parsePaymentDate(dto.paymentDate);
    const ctx = getCurrentRequestContext();
    const correlationId = ctx?.requestId ?? generateUuidV4();
    const ipAddress = ctx?.client.ipAddress ?? null;

    return this.idempotency.executeOnce<InvoiceSuccessEnvelope<InvoiceWireItem>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_INVOICES_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_INVOICES_LIMITS.MANUAL_PAYMENT_ENDPOINT,
        idempotencyKey,
        payload: {
          gymId: dto.gymId,
          amountMinor: amountMinor.toString(),
          currency,
          planName: dto.planName,
          paymentMethod: dto.paymentMethod ?? null,
          referenceNumber: dto.referenceNumber ?? null,
          paymentDate: dto.paymentDate ?? null,
          notes: dto.notes ?? null,
        },
      },
      async () => {
        const row = await this.unitOfWork.execute(ds, async (session) =>
          this.writeRepo.createManualPayment(session.manager, {
            gymId: dto.gymId,
            amountMinor,
            currency,
            planName: dto.planName,
            paymentMethod: dto.paymentMethod,
            referenceNumber: trimmedRef,
            notes: dto.notes,
            paymentDate,
            actorId,
            correlationId,
            ipAddress,
          }),
        );
        return {
          statusCode: HttpStatus.CREATED,
          body: {
            success: true,
            message: 'Manual payment recorded.',
            data: mapInvoiceRowToWire(row),
            requestId: correlationId,
          },
        };
      },
    );
  }

  /** Queues a durable outbox resend event idempotently without claiming live SMTP delivery. */
  async resendInvoice(
    actorId: string,
    invoiceId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<InvoiceSuccessEnvelope<null>>> {
    const ds = await this.masterDb.getDataSource();
    const ctx = getCurrentRequestContext();
    const correlationId = ctx?.requestId ?? generateUuidV4();
    const ipAddress = ctx?.client.ipAddress ?? null;

    return this.idempotency.executeOnce<InvoiceSuccessEnvelope<null>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_INVOICES_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_INVOICES_LIMITS.RESEND_ENDPOINT,
        idempotencyKey,
        payload: { invoiceId },
      },
      async () => {
        await this.unitOfWork.execute(ds, async (session) =>
          this.writeRepo.queueResend(session.manager, {
            invoiceId,
            actorId,
            correlationId,
            ipAddress,
          }),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Invoice resend queued for delivery.',
            data: null,
            requestId: correlationId,
          },
        };
      },
    );
  }

  private parsePaymentDate(raw: string | undefined): Date {
    if (!raw) return new Date();
    const datePrefix = raw.slice(0, 10);
    if (!isValidCalendarDate(datePrefix)) {
      throw new SuperadminInvoiceInvalidPayloadException(
        'paymentDate must be a valid calendar date.',
      );
    }
    const parsed = new Date(raw);
    if (!Number.isFinite(parsed.getTime())) {
      throw new SuperadminInvoiceInvalidPayloadException('paymentDate is invalid.');
    }
    return parsed;
  }
}
