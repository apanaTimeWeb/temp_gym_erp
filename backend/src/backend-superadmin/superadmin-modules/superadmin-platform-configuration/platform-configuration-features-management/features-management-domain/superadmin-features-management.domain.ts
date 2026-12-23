// RESPONSIBILITY: Pure domain model and normalization helpers for global feature flags & canary overrides (Rule 89).
// FLOW: Repos/Services -> FeatureFlagDomainModel / slugifyFeatureFlagKey / normalizeTenantIds -> mappers & writes.

import {
  FEATURE_FLAG_KEY_PATTERN,
  FEATURES_MANAGEMENT_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-constants/superadmin-features-management.constants';
import { SuperadminFeatureInvalidKeyException } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-exceptions/superadmin-features-management.exceptions';

/** Pure domain model representing one global feature flag and its active canary gym IDs. */
export class FeatureFlagDomainModel {
  constructor(
    public readonly id: string,
    public readonly flagKey: string,
    public readonly name: string,
    public readonly description: string,
    public readonly isGlobalEnabled: boolean,
    public readonly enabledTenantIds: readonly string[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

/** Derives and validates a safe snake_case flag_key from explicit key or display name. */
export function deriveFeatureFlagKey(rawInput: string): string {
  const normalized = rawInput
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, FEATURES_MANAGEMENT_LIMITS.MAX_FLAG_KEY_LENGTH);
  if (!FEATURE_FLAG_KEY_PATTERN.test(normalized)) {
    throw new SuperadminFeatureInvalidKeyException();
  }
  return normalized;
}

/** Deduplicates and sorts tenant UUID strings deterministically for idempotency and diff checks. */
export function normalizeTenantIds(ids: readonly string[] | undefined): string[] {
  if (!ids || ids.length === 0) return [];
  return [...new Set(ids.map((id) => id.trim().toLowerCase()))].sort();
}

/** Extracts display name safely from config_json, falling back to flagKey when absent. */
export function resolveFlagDisplayName(
  configJson: Record<string, unknown> | null,
  fallbackKey: string,
): string {
  const candidate = configJson?.name;
  if (typeof candidate === 'string' && candidate.trim().length > 0) {
    return candidate.trim();
  }
  return fallbackKey;
}

/** Returns true when a TypeORM/pg error carries PostgreSQL unique-violation SQLSTATE 23505. */
export function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  return e.code === '23505' || e.driverError?.code === '23505';
}
