// RESPONSIBILITY: Executes atomic parameterized SQL revocation of session, refresh tokens, push devices, audit & outbox (Rules 8A.1, 30, 39A, 52).
// FLOW: AuthLogoutOrchestratorService -> UnitOfWork -> AuthLogoutWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { AUTH_LOGOUT_EVENTS } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-constants/auth-logout-session-termination.constants';

import type { RevokeSessionPersistenceInput } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-types/auth-logout-session-termination.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/**
 * Write repository executing WET parameterized SQL against MASTER_DB session tables
 * without importing sibling sub-module entities or repositories (Rule 0A.2 & Rule 39A).
 */
@Injectable()
export class AuthLogoutWriteRepository {
  /** Revokes an active device session once, marks unrotated refresh tokens rotated, deactivates push devices, and appends audit + outbox. */
  async revokeSession(
    manager: EntityManager,
    input: RevokeSessionPersistenceInput,
  ): Promise<boolean> {
    const now = new Date();
    const rawUpdated: unknown = await manager.query(
      `UPDATE "auth_device_sessions"
       SET "revoked_at" = COALESCE("revoked_at", $1), "updated_at" = $1
       WHERE "id" = $2 AND "user_id" = $3 AND "revoked_at" IS NULL AND "deleted_at" IS NULL
       RETURNING "id"`,
      [now, input.sessionId, input.userId],
    );
    const updatedSessions = extractReturningRows<{ id: string }>(rawUpdated);

    if (updatedSessions.length === 0) {
      return false;
    }

    await manager.query(
      `UPDATE "auth_refresh_tokens"
       SET "rotated_at" = COALESCE("rotated_at", $1)
       WHERE "session_id" = $2 AND "rotated_at" IS NULL`,
      [now, input.sessionId],
    );

    await manager.query(
      `UPDATE "auth_push_devices"
       SET "is_active" = false, "updated_at" = $1
       WHERE "session_id" = $2 AND "user_id" = $3 AND "is_active" = true AND "deleted_at" IS NULL`,
      [now, input.sessionId, input.userId],
    );

    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: AUTH_LOGOUT_EVENTS.SESSION_REVOKED,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.sessionId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: {
        sessionId: input.sessionId,
        userId: input.userId,
        reason: 'USER_LOGOUT',
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxPayload);

    const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: null,
      actorId: input.userId,
      actorRole: input.actorRole,
      action: AUTH_LOGOUT_EVENTS.SESSION_REVOKED,
      entityType: 'auth_device_sessions',
      entityId: input.sessionId,
      oldValue: null,
      newValue: {
        revokedAt: now.toISOString(),
        reason: 'USER_LOGOUT',
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);

    return true;
  }
}
