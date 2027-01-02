// RESPONSIBILITY: Pure domain helpers for hostname normalization, hex color validation, and safe logo URL sanitization (zero ORM imports).
// FLOW: Used by QueryService and Mapper inside branding-resolver.

import { PUBLIC_BRANDING_DEFAULTS } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-constants/public-branding-resolver.constants';

const HOSTNAME_PATTERN = /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

/** Strips protocol, path, and port, returning lowercase candidate hostname. */
export function normalizeHostname(raw: string | undefined): string {
  if (!raw) return '';
  return raw.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0]?.split(':')[0] ?? '';
}

/** Validates RFC-style dotted hostname rejecting double dots, leading/trailing hyphens, and non-ASCII. */
export function isValidHostname(host: string): boolean {
  return HOSTNAME_PATTERN.test(host);
}

/** Validates 6-digit hex color, falling back to default Smart Gym 360 accent. */
export function sanitizePrimaryColor(color: string | null | undefined): string {
  return color && HEX_COLOR_PATTERN.test(color) ? color : PUBLIC_BRANDING_DEFAULTS.PRIMARY_COLOR;
}

/** Allows strictly http(s) absolute URLs or single-slash relative paths (blocks javascript:/data: XSS). */
export function sanitizeLogoUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (/^https?:\/\//i.test(trimmed) || /^\/(?!\/)/.test(trimmed)) {
    return trimmed;
  }
  return null;
}
