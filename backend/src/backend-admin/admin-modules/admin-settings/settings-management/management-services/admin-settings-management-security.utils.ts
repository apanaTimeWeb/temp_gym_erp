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

function isPrivateOrLoopbackIp(host: string): boolean {
  const bare = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  const version = isIP(bare);
  if (version === 4) {
    const [a = -1, b = -1] = bare.split('.').map((octet) => Number(octet));
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)
    );
  }
  if (version === 6) {
    const n = bare.toLowerCase();
    return n === '::1' || n === '::' || n.startsWith('fc') || n.startsWith('fd') || n.startsWith('fe80:');
  }
  return false;
}

/** Validates webhook URLs with HTTPS enforcement and SSRF defense against loopback/private/metadata targets. */
export function isSafeWebhookUrl(value: string): boolean {
  if (!isSafeAppStoreUrl(value)) return false;
  if (value === '') return true;
  try {
    const host = new URL(value).hostname.toLowerCase();
    if (BLOCKED_HOSTNAMES.has(host) || host.endsWith('.local') || host.endsWith('.internal')) return false;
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
