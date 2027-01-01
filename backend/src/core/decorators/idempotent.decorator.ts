// RESPONSIBILITY: Declares metadata marking mutation endpoints requiring Rule 103 Idempotency-Key enforcement.
// FLOW: @Idempotent() on controller method -> Reflector -> idempotency checks & OpenAPI contract parity.

import { SetMetadata } from '@nestjs/common';

/** Metadata key identifying non-naturally-idempotent mutations (Rule 103). */
export const IDEMPOTENT_METADATA_KEY = 'gym_erp:idempotent_required';

/**
 * Declares that a mutation endpoint requires a UUIDv4 Idempotency-Key header (Rule 103).
 * Accepts either Idempotency-Key or X-Idempotency-Key header.
 */
export const Idempotent = (): MethodDecorator => SetMetadata(IDEMPOTENT_METADATA_KEY, true);
