// RESPONSIBILITY: Pure PCI-safe mapper converting raw TENANT_DB payment method rows into PaymentMethodWire (Rule 35).
// FLOW: ReadRepository -> mapPaymentMethodRowToWire() -> QueryService (strips undefined optional fields & masks UPI).

import {
  maskPaymentUpiIdentifier,
  sanitizeLast4,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-domain/admin-billing-subscription-payment-methods.domain';

import type {
  PaymentMethodWire,
  RawPaymentMethodRow,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-types/admin-billing-subscription-payment-methods.types';

/** Maps one active payment method row into a PCI-safe wire DTO omitting `gateway_token_id`. */
export function mapPaymentMethodRowToWire(row: RawPaymentMethodRow): PaymentMethodWire {
  const last4 = sanitizeLast4(row.last4);
  const upiId = maskPaymentUpiIdentifier(row.upi_id_masked);
  const out: {
    id: string;
    type: RawPaymentMethodRow['method_type'];
    last4?: string;
    brand?: string;
    upiId?: string;
    bankName?: string;
    expiryMonth?: number;
    expiryYear?: number;
    isDefault: boolean;
  } = {
    id: row.id,
    type: row.method_type,
    isDefault: Boolean(row.is_default),
  };

  if (last4) out.last4 = last4;
  if (row.brand) out.brand = row.brand;
  if (upiId) out.upiId = upiId;
  if (row.bank_name) out.bankName = row.bank_name;
  if (row.expiry_month !== null && row.expiry_month !== undefined) {
    out.expiryMonth = Number(row.expiry_month);
  }
  if (row.expiry_year !== null && row.expiry_year !== undefined) {
    out.expiryYear = Number(row.expiry_year);
  }
  return out;
}
