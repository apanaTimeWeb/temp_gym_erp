// RESPONSIBILITY: Pure domain helpers for plan code generation, feature sanitization, tax BPS conversion, and ISO-4217 checks (zero ORM deps).
// FLOW: Orchestrator/Mapper -> pure domain helpers -> normalized integer minor-unit/BPS values.

import { randomBytes } from 'node:crypto';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  PLANS_LIMITS,
  PLANS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';
import {
  PlansInvalidCodeException,
  PlansInvalidCurrencyException,
  PlansInvalidFeaturesException,
  PlansInvalidNameException,
  PlansInvalidTaxRateException,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-exceptions/admin-billing-plans-catalog.exceptions';

/** Generates a normalized collision-resistant plan code when omitted on create. */
export function generatePlanCode(name: string): string {
  const slug = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20);
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `${slug || 'PLAN'}_${suffix}`.slice(0, PLANS_LIMITS.MAX_CODE_LENGTH);
}

/** Sanitizes, trims, and deduplicates plan feature strings safely (Rule 46). */
export function normalizePlanFeatures(features: readonly string[]): string[] {
  const unique = new Set<string>();
  for (const raw of features) {
    const cleaned = sanitizePlainText(raw).slice(0, PLANS_LIMITS.MAX_FEATURE_LENGTH);
    if (cleaned.length > 0) unique.add(cleaned);
    if (unique.size >= PLANS_LIMITS.MAX_FEATURES) break;
  }
  return Array.from(unique);
}

/** Sanitizes a plan name and rejects HTML-only/blank values under 2 characters. */
export function sanitizeAndAssertPlanName(raw: string): string {
  const cleaned = sanitizePlainText(raw).trim();
  if (cleaned.length < 2) throw new PlansInvalidNameException();
  return cleaned;
}

/** Sanitizes an explicitly provided plan code and rejects empty post-sanitization values. */
export function sanitizeAndAssertPlanCode(raw: string): string {
  const cleaned = sanitizePlainText(raw).trim().toUpperCase().slice(0, PLANS_LIMITS.MAX_CODE_LENGTH);
  if (cleaned.length === 0) throw new PlansInvalidCodeException();
  return cleaned;
}

/** Sanitizes plan features and rejects arrays left empty after HTML/whitespace stripping. */
export function assertNonEmptyPlanFeatures(features: readonly string[]): string[] {
  const normalized = normalizePlanFeatures(features);
  if (normalized.length === 0) throw new PlansInvalidFeaturesException();
  return normalized;
}

/** Converts optional percentage (`0..100`) or basis points (`0..10000`) cleanly to integer basis points. */
export function resolveTaxRateBps(taxRateBps?: number, taxRatePercent?: number): number | undefined {
  if (taxRateBps !== undefined) {
    if (!Number.isInteger(taxRateBps) || taxRateBps < 0 || taxRateBps > PLANS_LIMITS.MAX_TAX_BPS) {
      throw new PlansInvalidTaxRateException();
    }
    return taxRateBps;
  }
  if (taxRatePercent !== undefined) {
    if (!Number.isFinite(taxRatePercent) || taxRatePercent < 0 || taxRatePercent > 100) {
      throw new PlansInvalidTaxRateException();
    }
    const bps = Math.round(taxRatePercent * 100);
    if (bps < 0 || bps > PLANS_LIMITS.MAX_TAX_BPS) throw new PlansInvalidTaxRateException();
    return bps;
  }
  return undefined;
}

/** Validates ISO-4217 uppercase 3-letter currency code (Rule 109). */
export function assertIsoCurrency(raw: string): string {
  const upper = raw.trim().toUpperCase();
  if (!PLANS_PATTERNS.ISO_4217.test(upper)) {
    throw new PlansInvalidCurrencyException();
  }
  return upper;
}

/** Detects PostgreSQL unique constraint violation (`23505`). */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}
