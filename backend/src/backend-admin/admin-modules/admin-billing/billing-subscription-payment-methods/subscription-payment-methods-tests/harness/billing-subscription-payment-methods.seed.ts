// RESPONSIBILITY: Transactional, idempotent disposable-DB seed helper for billing-subscription-payment-methods (zero prod execution).
// FLOW: Disposable PG runner -> seedPaymentMethodFixture() -> repeat-safe synthetic tokenized record scoped to test gymId.

import type { EntityManager } from 'typeorm';

export interface PaymentMethodSeedInput {
  readonly id: string;
  readonly gymId: string;
  readonly provider: string;
  readonly gatewayTokenId: string;
  readonly methodType: 'CARD' | 'UPI' | 'NETBANKING';
  readonly brand?: string | null;
  readonly last4?: string | null;
  readonly upiIdMasked?: string | null;
  readonly bankName?: string | null;
  readonly expiryMonth?: number | null;
  readonly expiryYear?: number | null;
  readonly isDefault?: boolean;
}

/** Inserts one tokenized payment method idempotently for disposable PostgreSQL verification. */
export async function seedPaymentMethodFixture(
  manager: EntityManager,
  input: PaymentMethodSeedInput,
): Promise<void> {
  await manager.query(
    `INSERT INTO "tenant_payment_methods" (
       "id", "gym_id", "provider", "gateway_token_id", "method_type",
       "brand", "last4", "upi_id_masked", "bank_name", "expiry_month", "expiry_year", "is_default"
     )
     VALUES (
       $1::uuid, $2::uuid, $3, $4, $5::"tenant_pm_type_enum",
       $6, $7, $8, $9, $10, $11, $12
     )
     ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.provider,
      input.gatewayTokenId,
      input.methodType,
      input.brand ?? null,
      input.last4 ?? null,
      input.upiIdMasked ?? null,
      input.bankName ?? null,
      input.expiryMonth ?? null,
      input.expiryYear ?? null,
      input.isDefault ?? false,
    ],
  );
}
