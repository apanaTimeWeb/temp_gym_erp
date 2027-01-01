// RESPONSIBILITY: Pure domain helpers for invoice status filter normalization and safe integer minor-unit coercion (Rules 95, 109).
// FLOW: QueryService/Mapper -> pure domain helpers (zero ORM deps).

import { SUB_INVOICES_STATUSES } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-constants/admin-billing-subscription-invoices.constants';
import { SubInvoicesInvalidStatusException } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-exceptions/admin-billing-subscription-invoices.exceptions';

import type { SubscriptionInvoiceStatus } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-types/admin-billing-subscription-invoices.types';

/** Normalizes status filter (`ALL`/empty -> null, canonical uppercase enum otherwise). */
export function parseInvoiceStatusFilter(raw: string | undefined): SubscriptionInvoiceStatus | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  if (!upper || upper === 'ALL') return null;
  if ((SUB_INVOICES_STATUSES as readonly string[]).includes(upper)) {
    return upper as SubscriptionInvoiceStatus;
  }
  throw new SubInvoicesInvalidStatusException();
}

/** Converts BIGINT string/number column to exact base-10 integer string without float precision loss (Rule 109). */
export function toMinorString(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '0';
  return BigInt(String(value).trim() || '0').toString();
}

/** Converts exact minor-unit string to JS safe integer (clamping only avoided; preserves integer precision). */
export function toSafeMinorNumber(minorStr: string): number {
  const num = Number(minorStr);
  return Number.isSafeInteger(num) ? num : 0;
}
