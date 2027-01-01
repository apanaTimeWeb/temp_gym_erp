// RESPONSIBILITY: Provides centralized per-tenant dynamic feature-flag evaluation plumbing with fail-closed defaults (Rule 108).
// FLOW: Business service -> CoreFeatureFlagService.isEnabled(tenantId, flagKey) -> registered provider or safe false default.

import { Injectable } from '@nestjs/common';

/**
 * Pluggable backing provider interface for feature flag evaluation (e.g. MASTER_DB table or LaunchDarkly).
 * Keeps CoreFeatureFlagService free of domain logic and unapproved vendor lock-in (Rule 108).
 */
export interface FeatureFlagProvider {
  resolveFlag(tenantId: string | null, flagKey: string): Promise<boolean | null>;
}

/**
 * Cross-cutting feature flag resolution service (zero business logic, Rule 2 & Rule 108).
 * AI Notes: Never toggle business branches with raw process.env flags — evaluate dynamically here.
 */
@Injectable()
export class CoreFeatureFlagService {
  private provider: FeatureFlagProvider | null = null;

  /**
   * Registers the active host backing provider during application bootstrap.
   *
   * @param provider - Database/cache/vendor-backed feature flag evaluator.
   */
  registerProvider(provider: FeatureFlagProvider): void {
    this.provider = provider;
  }

  /**
   * Evaluates whether a named flag is enabled for the specified tenant (or globally when null).
   * Always fails closed to `false` when no provider is wired or the flag key is undefined.
   *
   * @param tenantId - Tenant gym UUID or null for global platform flags.
   * @param flagKey - Canonical SCREAMING_SNAKE_CASE feature flag key.
   * @returns True strictly when the backing provider explicitly enables the flag.
   */
  async isEnabled(tenantId: string | null, flagKey: string): Promise<boolean> {
    if (!this.provider || !flagKey.trim()) {
      return false;
    }
    const result = await this.provider.resolveFlag(tenantId, flagKey.trim());
    return result === true;
  }
}
