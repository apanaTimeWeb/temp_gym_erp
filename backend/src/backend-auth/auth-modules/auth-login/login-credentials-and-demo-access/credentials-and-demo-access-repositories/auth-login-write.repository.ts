// RESPONSIBILITY: Writes device session, hashed refresh token, audit log, and outbox event atomically (Rules 8A.1, 30, 52, 99).
// FLOW: LoginOrchestrator -> UnitOfWork -> AuthLoginWriteRepository (parameterized SQL into session tables — zero sibling imports!).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { AUTH_LOGIN_EVENTS } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-constants/auth-login-credentials-and-demo-access.constants';

import type { UserRole } from '@/core/constants/auth.roles.constants';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/**
 * Write repository using parameterized SQL inside the shared MASTER_DB transaction
 * to avoid cross-submodule imports into session-status-refresh-and-restore (Rule 0A.2 & Rule 39A).
 */
@Injectable()
export class AuthLoginWriteRepository {
  /** Inserts a new device session + hashed refresh token atomically inside the login transaction. */
  async createSessionWithRefreshToken(
    manager: EntityManager,
    input: {
      sessionId: string;
      userId: string;
      tokenFamilyId: string;
      refreshTokenHash: string;
      refreshExpiresAt: Date;
      platform?: string;
      appVersion?: string;
      ipAddress?: string;
    },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO "auth_device_sessions" ("id", "user_id", "platform", "app_version", "ip_address")
       VALUES ($1, $2, $3, $4, $5)`,
      [
        input.sessionId,
        input.userId,
        input.platform ?? 'WEB',
        input.appVersion ?? null,
        input.ipAddress ?? null,
      ],
    );

    await manager.query(
      `INSERT INTO "auth_refresh_tokens" ("session_id", "token_family_id", "token_hash", "expires_at")
       VALUES ($1, $2, $3, $4)`,
      [input.sessionId, input.tokenFamilyId, input.refreshTokenHash, input.refreshExpiresAt],
    );
  }

  /** Appends AUTH.SESSION.CREATED event to events_outbox and redacted audit_logs atomically. */
  async recordSessionCreated(
    manager: EntityManager,
    input: {
      userId: string;
      role: UserRole;
      gymId: string | null;
      sessionId: string;
      correlationId: string;
      ipAddress?: string;
    },
  ): Promise<void> {
    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: AUTH_LOGIN_EVENTS.SESSION_CREATED,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.sessionId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: {
        userId: input.userId,
        role: input.role,
        sessionId: input.sessionId,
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
      actorRole: input.role,
      action: AUTH_LOGIN_EVENTS.SESSION_CREATED,
      entityType: 'auth_device_sessions',
      entityId: input.sessionId,
      oldValue: null,
      newValue: {
        sessionId: input.sessionId,
        role: input.role,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }

  /**
   * Inserts an additional hashed refresh token atomically only if the session is still active (no TOCTOU race).
   */
  async insertRefreshTokenForSession(
    manager: EntityManager,
    input: {
      sessionId: string;
      tokenFamilyId: string;
      refreshTokenHash: string;
      refreshExpiresAt: Date;
    },
  ): Promise<boolean> {
    const rows = (await manager.query(
      `INSERT INTO "auth_refresh_tokens" ("session_id", "token_family_id", "token_hash", "expires_at")
       SELECT $1, $2, $3, $4
       WHERE EXISTS (
         SELECT 1 FROM "auth_device_sessions"
         WHERE "id" = $1 AND "revoked_at" IS NULL AND "deleted_at" IS NULL
       )
       RETURNING "id"`,
      [input.sessionId, input.tokenFamilyId, input.refreshTokenHash, input.refreshExpiresAt],
    )) as Array<{ id: string }>;
    return rows.length === 1;
  }

  /** Appends redacted AUTH.ACCOUNT.LOCKED outbox (UUID aggregateId) + audit entries when lockout triggers (Rules 30 & 54). */
  async recordAccountLocked(
    manager: EntityManager,
    input: {
      userId: string | null;
      emailHash: string;
      role: UserRole | null;
      gymId: string | null;
      correlationId: string;
      ipAddress?: string;
    },
  ): Promise<void> {
    const h = input.emailHash.toLowerCase();
    // events_outbox.aggregate_id is PostgreSQL `uuid`; derive a deterministic RFC-4122-shaped UUID when userId is absent.
    const aggregateId =
      input.userId ??
      `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: AUTH_LOGIN_EVENTS.ACCOUNT_LOCKED,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: {
        userId: input.userId,
        emailHash: input.emailHash,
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
      actorId: input.userId ?? 'anonymous',
      actorRole: input.role ?? 'UNKNOWN',
      action: AUTH_LOGIN_EVENTS.ACCOUNT_LOCKED,
      entityType: 'users',
      entityId: input.userId ?? input.emailHash,
      oldValue: null,
      newValue: { emailHash: input.emailHash } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }
}
