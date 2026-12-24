// RESPONSIBILITY: Repeat-safe test/disposable-PG seed helper for payments and payment_refunds (Rule 109, 119).
// FLOW: Disposable PG verifier / integration tests -> seedPaymentFixture() & seedPaymentRefundFixture().

import { PaymentRefundStatus } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/payment-refund.entity';
import {
  PaymentMethod,
  PaymentStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/payment.entity';

import type { EntityManager } from 'typeorm';

export interface SeedPaymentInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly memberId: string | null;
  readonly amountMinor: number;
  readonly feeMinor?: number;
  readonly gstAmountMinor?: number;
  readonly taxRateBps?: number;
  readonly discountMinor?: number;
  readonly currency?: string;
  readonly method: PaymentMethod;
  readonly status: PaymentStatus;
  readonly invoiceNumber?: string | null;
  readonly receiptNumber?: string | null;
  readonly referenceCode?: string | null;
  readonly couponCode?: string | null;
  readonly hsnCode?: string | null;
  readonly notes?: string | null;
  readonly paidAt?: string | null;
}

export interface SeedRefundInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly paymentId: string;
  readonly amountMinor: number;
  readonly currency?: string;
  readonly status?: PaymentRefundStatus;
  readonly reason?: string | null;
  readonly reversalJournalId?: string | null;
}

/** Inserts or keeps existing payment row idempotently by primary key `id`. */
export async function seedPaymentFixture(manager: EntityManager, input: SeedPaymentInput): Promise<string> {
  await manager.query(
    `INSERT INTO "payments" (
       "id","gym_id","branch_id","member_id","amount_minor","fee_minor",
       "gst_amount_minor","tax_rate_bps","discount_minor","currency","method","status",
       "invoice_number","receipt_number","reference_code","coupon_code","hsn_code","notes","paid_at"
     ) VALUES (
       $1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::int,$6::int,
       $7::int,$8::int,$9::int,$10,$11::"payments_method_enum",$12::"payments_status_enum",
       $13,$14,$15,$16,$17,$18,$19::timestamptz
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id, input.gymId, input.branchId, input.memberId, input.amountMinor, input.feeMinor ?? 0,
      input.gstAmountMinor ?? 0, input.taxRateBps ?? 0, input.discountMinor ?? 0,
      input.currency ?? 'INR', input.method, input.status,
      input.invoiceNumber ?? null, input.receiptNumber ?? null, input.referenceCode ?? null,
      input.couponCode ?? null, input.hsnCode ?? null, input.notes ?? null, input.paidAt ?? null,
    ],
  );
  return input.id;
}

/** Inserts or keeps existing refund row idempotently by primary key `id`. */
export async function seedPaymentRefundFixture(manager: EntityManager, input: SeedRefundInput): Promise<string> {
  await manager.query(
    `INSERT INTO "payment_refunds" (
       "id","gym_id","branch_id","payment_id","amount_minor","currency","status","reason","reversal_journal_id","processed_at"
     ) VALUES (
       $1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::int,$6,$7::"payment_refunds_status_enum",$8,$9::uuid,now()
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id, input.gymId, input.branchId, input.paymentId, input.amountMinor,
      input.currency ?? 'INR', input.status ?? PaymentRefundStatus.PROCESSED,
      input.reason ?? null, input.reversalJournalId ?? null,
    ],
  );
  return input.id;
}
