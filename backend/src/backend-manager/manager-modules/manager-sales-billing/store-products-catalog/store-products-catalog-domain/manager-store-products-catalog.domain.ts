// RESPONSIBILITY: Pure framework-free domain helpers for SKU generation, URL validation, sort allowlisting & PG error detection (Rules 34, 89).
// FLOW: Services/Orchestrator -> pure domain helpers (zero NestJS/TypeORM imports).

import { isIP } from 'node:net';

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

const BLOCKED_IMAGE_HOSTS = new Set(['localhost', 'localhost.localdomain', 'metadata.google.internal']);

function isPrivateImageIpv4(a: number, b: number): boolean {
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19)) || (a === 192 && b === 0) || a >= 224
  );
}

function isBlockedImageHost(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/\.+$/, '');
  if (!host || BLOCKED_IMAGE_HOSTS.has(host) || host.endsWith('.local') || host.endsWith('.internal')) return true;
  const bare = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  const ver = isIP(bare);
  if (ver === 4) {
    const [a = -1, b = -1] = bare.split('.').map(Number);
    return isPrivateImageIpv4(a, b);
  }
  if (ver === 6) {
    let normalized = bare.split('%')[0]?.toLowerCase() ?? '';
    const lastColon = normalized.lastIndexOf(':');
    if (lastColon !== -1 && normalized.slice(lastColon + 1).includes('.')) {
      const octets = normalized.slice(lastColon + 1).split('.').map(Number);
      if (octets.length !== 4 || octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) return true;
      const h1 = ((octets[0] ?? 0) << 8) | (octets[1] ?? 0);
      const h2 = ((octets[2] ?? 0) << 8) | (octets[3] ?? 0);
      normalized = `${normalized.slice(0, lastColon + 1)}${h1.toString(16)}:${h2.toString(16)}`;
    }
    const parts = normalized.split('::');
    if (parts.length > 2) return true;
    const left = parts[0] ? parts[0].split(':') : [];
    const right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
    const missing = 8 - left.length - right.length;
    if (parts.length === 1 && missing !== 0) return true;
    if (parts.length === 2 && missing < 0) return true;
    const full = parts.length === 2 ? [...left, ...Array<string>(missing).fill('0'), ...right] : left;
    const g = full.map((seg) => Number.parseInt(seg || '0', 16));
    if (g.length !== 8 || g.some((v) => Number.isNaN(v))) return true;
    if (g.every((v) => v === 0) || (g.slice(0, 7).every((v) => v === 0) && g[7] === 1)) return true;
    if (((g[0] ?? 0) & 0xfe00) === 0xfc00 || ((g[0] ?? 0) & 0xffc0) === 0xfe80 || ((g[0] ?? 0) & 0xff00) === 0xff00) return true;
    if (g[0] === 0x0064 && g[1] === 0xff9b && g[2] === 1) return true;
    const mapped = g.slice(0, 5).every((v) => v === 0) && (g[5] === 0xffff || g[5] === 0);
    const v4Translated = g.slice(0, 4).every((v) => v === 0) && g[4] === 0xffff && g[5] === 0;
    const nat64 = g[0] === 0x0064 && g[1] === 0xff9b && g.slice(2, 6).every((v) => v === 0);
    if (mapped || v4Translated || nat64) return isPrivateImageIpv4(((g[6] ?? 0) >> 8) & 0xff, (g[6] ?? 0) & 0xff);
    if (g[0] === 0x2002) return isPrivateImageIpv4(((g[1] ?? 0) >> 8) & 0xff, (g[1] ?? 0) & 0xff);
  }
  return false;
}

/** Checks optional image URL conforms strictly to public HTTPS scheme without userinfo or SSRF targets. */
export function isSafeProductImageUrl(url: string | undefined): boolean {
  if (url === undefined || url.trim() === '') return true;
  const trimmed = url.trim();
  if (!STORE_PRODUCT_PATTERNS.SAFE_IMAGE_URL.test(trimmed)) return false;
  if ([...trimmed].some((ch) => ch.charCodeAt(0) <= 0x20 || ch.charCodeAt(0) === 0x7f)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username !== '' || parsed.password !== '') return false;
    return !isBlockedImageHost(parsed.hostname);
  } catch {
    return false;
  }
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
