// RESPONSIBILITY: Internal raw PG row types and PCI-safe public wire contracts for billing-subscription-payment-methods (Rule 35).
// FLOW: ReadRepository -> RawPaymentMethodRow (omits gateway_token_id) -> Mapper -> PaymentMethodWire.

import type { TenantPaymentMethodType } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-repositories/tenant-payment-method.entity';

/** PCI-safe public wire contract (never exposes gateway_token_id or raw PAN/CVV/VPA). */
export interface PaymentMethodWire {
  readonly id: string;
  readonly type: TenantPaymentMethodType;
  readonly last4?: string;
  readonly brand?: string;
  readonly upiId?: string;
  readonly bankName?: string;
  readonly expiryMonth?: number;
  readonly expiryYear?: number;
  readonly isDefault: boolean;
}

/** Raw PostgreSQL projection excluding secret gateway_token_id. */
export interface RawPaymentMethodRow {
  readonly id: string;
  readonly method_type: TenantPaymentMethodType;
  readonly brand: string | null;
  readonly last4: string | null;
  readonly upi_id_masked: string | null;
  readonly bank_name: string | null;
  readonly expiry_month: number | null;
  readonly expiry_year: number | null;
  readonly is_default: boolean;
}

/** Input for persisting transactional outbox event + redacted audit log atomically. */
export interface PaymentMethodAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
