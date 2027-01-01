// RESPONSIBILITY: Enforces URL safety (HTTPS/no-userinfo/SSRF) and secret masking/encryption helpers (Rules 35, 43, 53).
// FLOW: DTO/Orchestrator/Mapper -> local security utilities -> safe URLs, encrypted ciphertext, redacted snapshots.

import { createHash } from 'node:crypto';
import { isIP } from 'node:net';

import {
  SETTINGS_MASK_PREFIX,
  SETTINGS_SECRET_STORAGE_KEYS,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';

const BLOCKED_HOSTNAMES = new Set(['localhost', 'localhost.localdomain', 'metadata.google.internal']);

function hasWhitespaceOrControlChar(value: string): boolean {
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    if (code <= 0x20 || code === 0x7f) return true;
  }
  return false;
}

/** Validates app-store URLs: strict HTTPS, non-empty host, zero userinfo/whitespace/control chars. */
export function isSafeAppStoreUrl(value: string): boolean {
  if (value === '') return true;
  if (!value.startsWith('https://') || hasWhitespaceOrControlChar(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.length > 0 && url.username === '' && url.password === '';
  } catch {
    return false;
  }
}

function isPrivateIpv4Octets(a: number, b: number): boolean {
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19)) || (a === 192 && b === 0) || a >= 224
  );
}

function expandIpv6Groups(raw: string): number[] | null {
  const cleaned = raw.split('%')[0]?.toLowerCase() ?? '';
  let input = cleaned;
  const lastColon = input.lastIndexOf(':');
  if (lastColon !== -1 && input.slice(lastColon + 1).includes('.')) {
    const octets = input.slice(lastColon + 1).split('.').map(Number);
    if (octets.length !== 4 || octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) return null;
    const h1 = ((octets[0] ?? 0) << 8) | (octets[1] ?? 0);
    const h2 = ((octets[2] ?? 0) << 8) | (octets[3] ?? 0);
    input = `${input.slice(0, lastColon + 1)}${h1.toString(16)}:${h2.toString(16)}`;
  }
  const parts = input.split('::');
  if (parts.length > 2) return null;
  const left = parts[0] ? parts[0].split(':') : [];
  const right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  const missing = 8 - left.length - right.length;
  if (parts.length === 1 && missing !== 0) return null;
  if (parts.length === 2 && missing < 0) return null;
  const full = parts.length === 2 ? [...left, ...Array<string>(missing).fill('0'), ...right] : left;
  if (full.length !== 8) return null;
  const groups = full.map((g) => Number.parseInt(g || '0', 16));
  return groups.some((g) => Number.isNaN(g) || g < 0 || g > 0xffff) ? null : groups;
}

function isPrivateOrLoopbackIp(host: string): boolean {
  const bare = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  const version = isIP(bare);
  if (version === 4) {
    const [a = -1, b = -1] = bare.split('.').map((octet) => Number(octet));
    return isPrivateIpv4Octets(a, b);
  }
  if (version === 6) {
    const g = expandIpv6Groups(bare);
    if (!g) return true;
    const isAllZero = g.every((v) => v === 0);
    const isLoopback = g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0 && g[6] === 0 && g[7] === 1;
    if (isAllZero || isLoopback) return true;
    if (((g[0] ?? 0) & 0xfe00) === 0xfc00 || ((g[0] ?? 0) & 0xffc0) === 0xfe80 || ((g[0] ?? 0) & 0xff00) === 0xff00) return true;
    const isV4Mapped = g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0xffff;
    const isV4Compat = g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0;
    const isV4Translated = g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0xffff && g[5] === 0;
    const isNat64WellKnown = g[0] === 0x0064 && g[1] === 0xff9b && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0;
    const isNat64Local = g[0] === 0x0064 && g[1] === 0xff9b && g[2] === 1;
    if (isNat64Local) return true;
    if (isV4Mapped || isV4Compat || isV4Translated || isNat64WellKnown) {
      return isPrivateIpv4Octets(((g[6] ?? 0) >> 8) & 0xff, (g[6] ?? 0) & 0xff);
    }
    if (g[0] === 0x2002) {
      return isPrivateIpv4Octets(((g[1] ?? 0) >> 8) & 0xff, (g[1] ?? 0) & 0xff);
    }
  }
  return false;
}

/** Validates webhook URLs with HTTPS enforcement and SSRF defense against loopback/private/metadata targets. */
export function isSafeWebhookUrl(value: string): boolean {
  if (!isSafeAppStoreUrl(value)) return false;
  if (value === '') return true;
  try {
    const host = new URL(value).hostname.toLowerCase().replace(/\.+$/, '');
    if (!host || BLOCKED_HOSTNAMES.has(host) || host.endsWith('.local') || host.endsWith('.internal')) return false;
    return !isPrivateOrLoopbackIp(host);
  } catch {
    return false;
  }
}

/** Returns true when a submitted secret value represents an unchanged masked placeholder. */
export function isMaskedSecretPlaceholder(value: string): boolean {
  return value.startsWith(SETTINGS_MASK_PREFIX);
}

/** Produces a deterministic masked preview revealing at most the last 4 characters for long secrets. */
export function maskSecretValue(plaintext: string): string {
  if (plaintext.length === 0) return '';
  return plaintext.length < 8 ? SETTINGS_MASK_PREFIX : `${SETTINGS_MASK_PREFIX}${plaintext.slice(-4)}`;
}

/** Computes a SHA-256 fingerprint so idempotency records never store raw secrets (Rules 53, 103). */
export function fingerprintSecretForIdempotency(value: string | undefined): string | undefined {
  return value === undefined ? undefined : createHash('sha256').update(value, 'utf8').digest('hex');
}

/** Scrubs plaintext secrets and ciphertext keys before writing audit_logs or events_outbox (Rules 30, 35). */
export function redactSettingsSnapshot(snapshot: Record<string, unknown>): Record<string, unknown> {
  const redacted: Record<string, unknown> = {};
  const secretKeys = new Set<string>([
    'apiKey',
    'razorpayWebhookSecret',
    SETTINGS_SECRET_STORAGE_KEYS.API_KEY_ENCRYPTED,
    SETTINGS_SECRET_STORAGE_KEYS.WEBHOOK_SECRET_ENCRYPTED,
  ]);
  for (const [key, val] of Object.entries(snapshot)) {
    if (secretKeys.has(key)) {
      redacted[key] = val ? '[REDACTED]' : '';
    } else if (val && typeof val === 'object' && !Array.isArray(val)) {
      redacted[key] = redactSettingsSnapshot(val as Record<string, unknown>);
    } else {
      redacted[key] = val;
    }
  }
  return redacted;
}
