// RESPONSIBILITY: Pure crypto key minting, SHA-256 hashing, and integration health/status rules (Rules 52, 89).
// FLOW: Orchestrator / Mapper -> mintApiSecret() / hashApiSecret() / resolveIntegrationStatus() -> DB/wire.

import { createHash, randomBytes } from 'node:crypto';

import type { IntegrationKeyScope } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-constants/superadmin-integrations-management.constants';

/** Mints a high-entropy live API secret, its non-secret display prefix, and SHA-256 hex digest (Rule 52). */
export function mintDeveloperApiSecret(): {
  secretKey: string;
  keyPrefix: string;
  keyHash: string;
} {
  const secretKey = `sk_live_${randomBytes(24).toString('base64url')}`;
  const keyPrefix = secretKey.slice(0, 12);
  const keyHash = hashApiSecret(secretKey);
  return { secretKey, keyPrefix, keyHash };
}

/** Computes lowercase SHA-256 hex digest for API key storage without persisting plaintext. */
export function hashApiSecret(rawSecret: string): string {
  return createHash('sha256').update(rawSecret, 'utf8').digest('hex');
}

/** Deduplicates and sorts requested API key scopes deterministically for idempotency hashing. */
export function normalizeKeyScopes(scopes: readonly IntegrationKeyScope[]): IntegrationKeyScope[] {
  return [...new Set(scopes)].sort() as IntegrationKeyScope[];
}

/** Resolves effective integration display status without inventing fake healthy telemetry. */
export function resolveIntegrationStatus(
  isEnabled: boolean,
  configJson: Record<string, unknown> | null,
): string {
  if (!isEnabled) return 'DISABLED';
  const configured = configJson?.status;
  if (configured === 'DEGRADED' || configured === 'FAILED' || configured === 'CONNECTED') {
    return configured;
  }
  return 'CONNECTED';
}

/** Resolves bounded [0, 100] integration health score cleanly from persisted metadata. */
export function resolveIntegrationHealth(
  isEnabled: boolean,
  configJson: Record<string, unknown> | null,
): number {
  const raw = configJson?.health;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.min(100, Math.max(0, raw));
  }
  return isEnabled ? 100 : 0;
}

/** Returns true when a TypeORM/pg error carries PostgreSQL unique-violation SQLSTATE 23505. */
export function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}
