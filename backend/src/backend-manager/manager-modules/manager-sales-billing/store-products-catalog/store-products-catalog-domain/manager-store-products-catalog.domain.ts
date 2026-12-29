// RESPONSIBILITY: Pure framework-free domain helpers for SKU generation, URL validation, sort allowlisting & PG error detection (Rules 34, 89).
// FLOW: Services/Orchestrator -> pure domain helpers (zero NestJS/TypeORM imports).

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { STORE_PRODUCT_PATTERNS } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-constants/manager-store-products-catalog.constants';

import type { StoreProductSortBy } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-types/manager-store-products-catalog.types';

/** Normalizes caller-supplied SKU or generates a unique branch-safe uppercase SKU when omitted. */
export function resolveProductSku(rawSku: string | undefined): string {
  const cleaned = rawSku?.trim().toUpperCase().replace(/\s+/g, '-');
  if (cleaned && cleaned.length > 0) return cleaned.slice(0, 64);
  return `SKU-${generateUuidV4().slice(0, 8).toUpperCase()}`;
}

/** Maps allowlisted sortBy token strictly to safe quoted SQL column identifiers (prevents SQL injection — Rule 89). */
export function resolveSafeSortColumn(sortBy: StoreProductSortBy): string {
  switch (sortBy) {
    case 'name':
      return '"name"';
    case 'price':
      return '"price_minor"';
    case 'stock':
      return '"stock_qty"';
    default:
      return '"created_at"';
  }
}

/** Maps allowlisted sortBy token strictly to safe TypeORM entity property names for QueryBuilder orderBy. */
export function resolveSafeSortProperty(
  sortBy: StoreProductSortBy,
): 'name' | 'priceMinor' | 'stockQty' | 'createdAt' {
  switch (sortBy) {
    case 'name':
      return 'name';
    case 'price':
      return 'priceMinor';
    case 'stock':
      return 'stockQty';
    default:
      return 'createdAt';
  }
}

/** Checks optional image URL conforms strictly to HTTPS scheme (SSRF/XSS hygiene). */
export function isSafeProductImageUrl(url: string | undefined): boolean {
  if (url === undefined || url.trim() === '') return true;
  return STORE_PRODUCT_PATTERNS.SAFE_IMAGE_URL.test(url.trim());
}

/** Escapes PostgreSQL LIKE/ILIKE wildcards (\\, %, _) to prevent wildcard injection. */
export function escapeProductLikePattern(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

/** Returns true when a driver error wraps PostgreSQL unique_violation (23505). */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: unknown; driverError?: { code?: unknown } };
  return record.code === '23505' || record.driverError?.code === '23505';
}
