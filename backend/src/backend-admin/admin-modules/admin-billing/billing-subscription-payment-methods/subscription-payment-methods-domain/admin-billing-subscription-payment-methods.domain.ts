// RESPONSIBILITY: Pure PCI-safe masking and PostgreSQL constraint helpers for billing-subscription-payment-methods (zero ORM deps, Rule 35).
// FLOW: Mapper/Orchestrator -> pure deterministic helpers.

import { PAYMENT_METHODS_PATTERNS } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-constants/admin-billing-subscription-payment-methods.constants';

/** Masks a UPI identifier (mirrors FE masking rules; short local parts never exposed). */
export function maskPaymentUpiIdentifier(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const at = trimmed.lastIndexOf('@');
  if (at < 1 || at === trimmed.length - 1) return '••••';
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  if (local.includes('•')) return `${local}@${domain}`;
  const visiblePrefix = local.length >= 4 ? local.slice(0, 2) : '';
  return `${visiblePrefix}${'•'.repeat(Math.max(3, local.length - visiblePrefix.length))}@${domain}`;
}

/** Ensures only valid 4-digit card suffixes ever surface on wire responses. */
export function sanitizeLast4(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return PAYMENT_METHODS_PATTERNS.LAST4.test(trimmed) ? trimmed : undefined;
}

/** Detects PostgreSQL unique constraint violation (`23505`). */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}
