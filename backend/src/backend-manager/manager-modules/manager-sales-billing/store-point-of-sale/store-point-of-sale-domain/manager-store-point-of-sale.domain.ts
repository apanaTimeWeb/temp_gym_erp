// RESPONSIBILITY: Pure POS domain helpers (method normalization, cart merge, safe-int pricing, order number, PG errors).
// FLOW: Orchestrator -> calls pure deterministic helpers (zero ORM imports, Rules 71, 89, 109).

import { randomBytes } from 'node:crypto';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  STORE_POS_LIMITS,
  type StorePosPaymentMethod,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-constants/manager-store-point-of-sale.constants';

import type {
  StorePosLockedProductRow,
  StorePosMergedItem,
  StorePosPricedLine,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-types/manager-store-point-of-sale.types';

const METHOD_ALIAS_MAP: Record<string, StorePosPaymentMethod> = {
  cash: 'CASH',
  upi: 'UPI',
  card: 'CARD',
  debit: 'CARD',
  credit: 'CARD',
  banktransfer: 'BANK_TRANSFER',
  bank_transfer: 'BANK_TRANSFER',
  netbanking: 'BANK_TRANSFER',
  cheque: 'CHEQUE',
  check: 'CHEQUE',
  online: 'ONLINE_GATEWAY',
  onlinegateway: 'ONLINE_GATEWAY',
  online_gateway: 'ONLINE_GATEWAY',
};

/** Maps FE payment method labels to canonical DB CHECK enum values (null if unsupported). */
export function normalizePosPaymentMethod(raw: string): StorePosPaymentMethod | null {
  const key = raw.trim().toLowerCase().replaceAll(' ', '').replaceAll('-', '_');
  return METHOD_ALIAS_MAP[key] ?? null;
}

/** Merges duplicate productId entries in sorted order to guarantee deadlock-free FOR UPDATE locking. */
export function mergeAndSortCartItems(rawItems: Array<{ productId: string; qty: number }>): StorePosMergedItem[] {
  const qtyByProduct = new Map<string, number>();
  for (const item of rawItems) {
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.qty);
  }
  return Array.from(qtyByProduct.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([productId, qty]) => ({ productId, qty }));
}

/** Computes authoritative minor-unit lines & total strictly from locked DB rows (checks currency & safe int). */
export function priceLockedCart(
  merged: StorePosMergedItem[],
  productMap: Map<string, StorePosLockedProductRow>,
): { lines: StorePosPricedLine[]; totalMinor: number; currency: string; error?: 'MIXED_CURRENCY' | 'INVALID_TOTAL' } {
  const lines: StorePosPricedLine[] = [];
  let totalMinor = 0;
  let currency = '';

  for (const entry of merged) {
    const prod = productMap.get(entry.productId);
    if (!prod) continue;
    const rowCurrency = (prod.currency || STORE_POS_LIMITS.DEFAULT_CURRENCY).toUpperCase();
    if (!currency) currency = rowCurrency;
    else if (currency !== rowCurrency) return { lines: [], totalMinor: 0, currency, error: 'MIXED_CURRENCY' };

    const unitPriceMinor = Number(prod.price_minor);
    const lineTotalMinor = unitPriceMinor * entry.qty;
    if (!Number.isSafeInteger(unitPriceMinor) || unitPriceMinor < 0 || !Number.isSafeInteger(lineTotalMinor)) {
      return { lines: [], totalMinor: 0, currency, error: 'INVALID_TOTAL' };
    }
    totalMinor += lineTotalMinor;
    if (!Number.isSafeInteger(totalMinor)) {
      return { lines: [], totalMinor: 0, currency, error: 'INVALID_TOTAL' };
    }
    lines.push({
      productId: prod.id,
      productName: prod.name,
      productUnit: prod.unit,
      qty: entry.qty,
      unitPriceMinor,
      lineTotalMinor,
    });
  }
  return { lines, totalMinor, currency: currency || STORE_POS_LIMITS.DEFAULT_CURRENCY };
}

/** Combines optional sanitized notes and customerName safely within DB varchar(500) ceiling. */
export function composeOrderNotes(notes?: string, customerName?: string): string | null {
  const parts: string[] = [];
  const cleanCustomer = customerName ? sanitizePlainText(customerName) : '';
  const cleanNotes = notes ? sanitizePlainText(notes) : '';
  if (cleanCustomer) parts.push(`Customer: ${cleanCustomer}`);
  if (cleanNotes) parts.push(cleanNotes);
  if (parts.length === 0) return null;
  return parts.join(' | ').slice(0, STORE_POS_LIMITS.MAX_NOTES_LEN);
}

/** Generates a collision-resistant branch order number anchored to tenant IANA date. */
export function generatePosOrderNumber(timezone: string, now: Date = new Date()): string {
  const compactDate = formatDateInTimezone(now, timezone).replaceAll('-', '');
  return `POS-${compactDate}-${randomBytes(4).toString('hex').toUpperCase()}`;
}

/** Checks PostgreSQL unique constraint violation code 23505 cleanly without unsafe casts. */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: unknown; driverError?: { code?: unknown } };
  return candidate.code === '23505' || candidate.driverError?.code === '23505';
}
