// RESPONSIBILITY: Attaches centralized rate-limit tier metadata to controllers/routes (Rule 44).
// FLOW: @RateLimitTier(RATE_LIMIT_TIERS.*) -> Reflector -> Redis sliding-window rate limiter guard.

import { SetMetadata } from '@nestjs/common';

import type { RateLimitTierConfig } from '@/core/config/rate-limit.config';

/** Metadata key storing the centralized RateLimitTierConfig descriptor. */
export const RATE_LIMIT_TIER_METADATA_KEY = 'gym_erp:rate_limit_tier';

/**
 * Assigns a centralized rate-limit tier from RATE_LIMIT_TIERS (Rule 44).
 * Never pass hardcoded numeric ceilings in controllers.
 *
 * @param tier - Tier constant imported from '@/core/config/rate-limit.config'.
 */
export const RateLimitTier = (tier: RateLimitTierConfig): MethodDecorator & ClassDecorator =>
  SetMetadata(RATE_LIMIT_TIER_METADATA_KEY, tier);
