// RESPONSIBILITY: Implements documented Rule 81 stub handler for POST /api/v1/auth/exit-ghost-login (Rules 8B, 81, 103).
// FLOW: GhostCommandController -> validates UUIDv4 Idempotency-Key -> returns X-Stub-Response acknowledgement.

import { Injectable } from '@nestjs/common';

import { isUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  AUTH_GHOST_ERROR_CODES,
  AUTH_GHOST_MESSAGES,
} from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-constants/auth-session-ghost-restoration.constants';
import { AuthGhostIdempotencyException } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-exceptions/auth-session-ghost-restoration.exceptions';
import { AuthSessionGhostRestorationMapper } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-mappers/auth-session-ghost-restoration.mapper';

import type { AuthGhostRestoreResult } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-types/auth-session-ghost-restoration.types';

/**
 * Documented Wave 1 stub service pending Wave 2 backend-superadmin impersonation session ledger.
 * Cookie restoration currently occurs inside the Next.js BFF route handler.
 */
@Injectable()
export class AuthGhostOrchestratorService {
  constructor(private readonly tenantContext: TenantContextService) {}

  /** Validates Idempotency-Key UUIDv4 and emits a strict null-data stub acknowledgement (Rule 81). */
  acknowledgeGhostExit(
    actorUserId: string,
    idempotencyKey: string | undefined,
    reason?: string,
  ): AuthGhostRestoreResult {
    if (!idempotencyKey || idempotencyKey.trim().length === 0) {
      throw new AuthGhostIdempotencyException(
        AUTH_GHOST_ERROR_CODES.IDEMPOTENCY_REQUIRED,
        'Idempotency-Key header is required to exit ghost login.',
      );
    }
    if (!isUuidV4(idempotencyKey.trim())) {
      throw new AuthGhostIdempotencyException(
        AUTH_GHOST_ERROR_CODES.IDEMPOTENCY_INVALID,
        'Idempotency-Key must be a valid UUIDv4 value.',
      );
    }

    AuthSessionGhostRestorationMapper.toDomain(actorUserId, reason);
    return {
      restored: false,
      stub: true,
      body: {
        success: true,
        message: AUTH_GHOST_MESSAGES.GHOST_RESTORED_STUB,
        data: null,
        requestId: this.tenantContext.getRequestId(),
      },
    };
  }
}
