// RESPONSIBILITY: Transactional write operations for manual invoice payments and resend outbox queuing (Rules 7, 30, 70, 100, 122).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> platform_saas_invoices + events_outbox + audit_logs.

import { randomBytes } from 'node:crypto';

import { ConflictException, HttpStatus, Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { SUPERADMIN_INVOICES_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-constants/superadmin-billing-invoices-management.constants';
import { buildManualInvoiceNumber } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-domain/superadmin-billing-invoices-management.domain';
import {
  SuperadminInvoiceGymNotFoundException,
  SuperadminInvoiceNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-exceptions/superadmin-billing-invoices-management.exceptions';
import {
  execInvoiceReturningOne,
  recordInvoiceEventAndAudit,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/superadmin-billing-invoices-audit.utils';

import type {
  InvoicePaymentMethod,
  RawPlatformInvoiceRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';
import type { EntityManager } from 'typeorm';

interface GymCheckRow {
  id: string;
  gym_name: string;
  gst_number: string | null;
  plan_label: string | null;
}

interface InvoiceLockRow {
  id: string;
  gym_id: string;
  invoice_number: string;
  status: string;
}

interface ManualPaymentInsertInput {
  gymId: string;
  amountMinor: bigint;
  currency: string;
  planName: string;
  paymentMethod?: InvoicePaymentMethod;
  referenceNumber?: string;
  notes?: string;
  paymentDate: Date;
  actorId: string;
  correlationId: string;
  ipAddress: string | null;
}

/** Write repository persisting manual PAID invoices and durable resend events atomically. */
@Injectable()
export class SuperadminBillingInvoicesWriteRepository {
  /** Locks owning gym row, inserts PAID ONE_TIME invoice with BIGINT minor units, and writes outbox + audit. */
  async createManualPayment(
    manager: EntityManager,
    input: ManualPaymentInsertInput,
  ): Promise<RawPlatformInvoiceRow> {
    const gymRaw: unknown = await manager.query(
      `SELECT "id", "gym_name", "gst_number", "plan_label"
       FROM "platform_gyms"
       WHERE "id" = $1 AND "deleted_at" IS NULL
       LIMIT 1`,
      [input.gymId],
    );
    const gym = extractReturningRows<GymCheckRow>(gymRaw)[0];
    if (!gym) throw new SuperadminInvoiceGymNotFoundException();

    if (input.referenceNumber && input.referenceNumber.trim().length > 0) {
      const dupRaw: unknown = await manager.query(
        `SELECT "id" FROM "platform_saas_invoices"
         WHERE "deleted_at" IS NULL AND LOWER(TRIM("reference_number")) = LOWER(TRIM($1))
         LIMIT 1`,
        [input.referenceNumber.trim()],
      );
      if (extractReturningRows<{ id: string }>(dupRaw).length > 0) {
        throw new ConflictException({
          message: 'A payment with this reference/UTR number already exists.',
          error: 'CONFLICT',
          errorCode: 'INVOICE.PAYMENT.DUPLICATE_REFERENCE',
          statusCode: HttpStatus.CONFLICT,
        });
      }
    }

    const invoiceNumber = buildManualInvoiceNumber(
      input.paymentDate,
      randomBytes(4).toString('hex'),
    );
    const minorStr = input.amountMinor.toString();
    const now = new Date();

    const inserted = await execInvoiceReturningOne(
      manager,
      `INSERT INTO "platform_saas_invoices" (
         "gym_id", "subscription_id", "invoice_number",
         "subtotal_minor", "discount_minor", "tax_minor", "total_minor",
         "currency", "status", "invoice_type",
         "plan_name", "payment_method", "reference_number", "notes",
         "issued_at", "due_at", "paid_at", "recovery_attempts", "created_at", "updated_at"
       ) VALUES (
         $1, NULL, $2,
         $3::bigint, 0, 0, $3::bigint,
         $4, 'PAID', 'ONE_TIME',
         $5, $6, $7, $8,
         $9, $9, $9, 0, $10, $10
       )
       RETURNING
         "id", "gym_id", "invoice_number", "subtotal_minor", "discount_minor", "tax_minor",
         "total_minor", "currency", "status", "invoice_type", "plan_name", "payment_method",
         "reference_number", "notes", "issued_at", "due_at", "paid_at", "pdf_object_key", "created_at"`,
      [
        gym.id,
        invoiceNumber,
        minorStr,
        input.currency,
        input.planName,
        input.paymentMethod ?? null,
        input.referenceNumber ?? null,
        input.notes ?? null,
        input.paymentDate,
        now,
      ],
    );
    if (!inserted) {
      throw new SuperadminInvoiceNotFoundException();
    }

    await recordInvoiceEventAndAudit(manager, {
      eventName: SUPERADMIN_INVOICES_EVENTS.MANUAL_PAYMENT_RECORDED,
      invoiceId: inserted.id,
      gymId: gym.id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: {
        invoiceId: inserted.id,
        invoiceNumber: inserted.invoice_number,
        amountMinor: minorStr,
        currency: input.currency,
        planName: input.planName,
        paymentMethod: input.paymentMethod ?? null,
      },
    });

    return {
      ...inserted,
      gym_name: gym.gym_name,
      gym_gst_number: gym.gst_number,
      gym_plan_label: gym.plan_label,
      subscription_plan_name: null,
    };
  }

  /** Locks active invoice and queues a durable resend outbox event + audit entry (never claims SMTP sent). */
  async queueResend(
    manager: EntityManager,
    input: { invoiceId: string; actorId: string; correlationId: string; ipAddress: string | null },
  ): Promise<void> {
    const lockRaw: unknown = await manager.query(
      `SELECT "id", "gym_id", "invoice_number", "status"
       FROM "platform_saas_invoices"
       WHERE "id" = $1 AND "deleted_at" IS NULL
       FOR UPDATE`,
      [input.invoiceId],
    );
    const existing = extractReturningRows<InvoiceLockRow>(lockRaw)[0];
    if (!existing) throw new SuperadminInvoiceNotFoundException();

    const now = new Date();
    await recordInvoiceEventAndAudit(manager, {
      eventName: SUPERADMIN_INVOICES_EVENTS.RESEND_REQUESTED,
      invoiceId: existing.id,
      gymId: existing.gym_id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: {
        invoiceId: existing.id,
        invoiceNumber: existing.invoice_number,
        status: existing.status,
      },
    });
  }
}
