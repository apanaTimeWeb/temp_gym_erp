// RESPONSIBILITY: Maps payment method and status wire codes to semantic badge classes for finance_payments tables.
// DATA FLOW: raw payment method/status -> helper -> canonical key & semantic Tailwind token pair.

import { FINANCE_STATUS_STYLES } from '@/app/frontend_admin/admin_finance/finance_payments/constants/AdminFinancePaymentsConstants';

/** Normalizes backend payment method enum codes onto existing style/label lookup keys. */
export function normalizePaymentMethodKey(raw: string): string {
  const upper = raw.toUpperCase();
  if (upper === 'UPI') return 'UPI';
  if (upper === 'CASH') return 'Cash';
  if (upper === 'CARD') return 'Card';
  if (upper === 'NETBANKING' || upper === 'BANK_TRANSFER' || upper === 'ONLINE_GATEWAY' || upper === 'CHEQUE') {
    return 'NetBanking';
  }
  return raw;
}

/** Resolves semantic background/text token classes for a payment status wire value. */
export function resolvePaymentStatusStyle(raw: string): { bg: string; text: string } {
  if (FINANCE_STATUS_STYLES[raw]) return FINANCE_STATUS_STYLES[raw];
  const upper = raw.toUpperCase();
  if (upper === 'PAID' || upper === 'COMPLETED' || upper === 'SETTLED') {
    return { bg: 'bg-success-bg', text: 'text-success-text' };
  }
  if (upper === 'FAILED' || upper === 'REVERSED' || upper === 'DUE') {
    return { bg: 'bg-danger-bg', text: 'text-danger-text' };
  }
  if (upper === 'PENDING' || upper === 'PARTIAL' || upper === 'REFUNDED') {
    return { bg: 'bg-warning-bg', text: 'text-warning-text' };
  }
  return { bg: 'bg-input', text: 'text-secondary' };
}
