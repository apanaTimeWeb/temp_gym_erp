// RESPONSIBILITY: Repeat-safe disposable MASTER_DB seed helper for platform_saas_invoices read verification.
// FLOW: Disposable PG verification script -> seedSaasInvoiceFixture() -> idempotent INSERT ON CONFLICT DO NOTHING.

import type { EntityManager } from 'typeorm';

export interface SaasInvoiceSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly subscriptionId: string | null;
  readonly invoiceNumber: string;
  readonly subtotalMinor: string;
  readonly taxMinor: string;
  readonly totalMinor: string;
  readonly status: 'DRAFT' | 'ISSUED' | 'PAID' | 'OVERDUE' | 'FAILED' | 'VOID';
  readonly pdfObjectKey?: string | null;
  readonly planName?: string | null;
}

/** Inserts a deterministic SaaS invoice row idempotently (safe to call twice). */
export async function seedSaasInvoiceFixture(
  manager: EntityManager,
  input: SaasInvoiceSeedInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "platform_saas_invoices" (
       "id", "gym_id", "subscription_id", "invoice_number",
       "subtotal_minor", "discount_minor", "tax_minor", "total_minor",
       "currency", "status", "plan_name", "pdf_object_key", "issued_at"
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4,
       $5::bigint, 0, $6::bigint, $7::bigint,
       'INR', $8::"plat_saas_inv_status_enum", $9, $10, now()
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.subscriptionId,
      input.invoiceNumber,
      input.subtotalMinor,
      input.taxMinor,
      input.totalMinor,
      input.status,
      input.planName ?? null,
      input.pdfObjectKey ?? null,
    ],
  );
}
