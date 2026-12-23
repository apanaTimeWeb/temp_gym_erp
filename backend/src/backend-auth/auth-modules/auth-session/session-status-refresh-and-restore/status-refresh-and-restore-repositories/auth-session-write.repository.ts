// RESPONSIBILITY: Executes atomic refresh-token rotation, reuse-breach revocation, audit log, and outbox writes (Rules 8A.1, 30, 52, 99, 123).
// FLOW: RefreshOrchestrator -> UnitOfWork -> AuthSessionWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { AUTH_SESSION_EVENTS } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-constants/auth-session-status-refresh-and-restore.constants';
import { AuthDeviceSessionEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-device-session.entity';
import { AuthPushDeviceEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-push-device.entity';
import { AuthRefreshTokenEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-refresh-token.entity';

import type { UserRole } from '@/core/constants/auth.roles.constants';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository owning refresh rotation and breach-containment revocation (Rule 52). */
@Injectable()
export class AuthSessionWriteRepository {
  /** Atomically marks the prior refresh token rotated and inserts its successor hash. */
  async rotateRefreshToken(
    manager: EntityManager,
    input: {
      oldTokenId: string;
      sessionId: string;
      tokenFamilyId: string;
      newTokenHash: string;
      newExpiresAt: Date;
    },
  ): Promise<void> {
    const tokenRepo = manager.getRepository(AuthRefreshTokenEntity);
    await tokenRepo.update({ id: input.oldTokenId }, { rotatedAt: new Date() });
    await tokenRepo.insert(
      tokenRepo.create({
        sessionId: input.sessionId,
        tokenFamilyId: input.tokenFamilyId,
        tokenHash: input.newTokenHash,
        expiresAt: input.newExpiresAt,
        rotatedAt: null,
        reusedAt: null,
      }),
    );
  }

  /**
   * Appends a successor hashed token atomically only if the session is still active (Rule 103, zero TOCTOU race).
   */
  async insertReplayRefreshToken(
    manager: EntityManager,
    input: {
      sessionId: string;
      tokenFamilyId: string;
      newTokenHash: string;
      newExpiresAt: Date;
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
      [input.sessionId, input.tokenFamilyId, input.newTokenHash, input.newExpiresAt],
    )) as Array<{ id: string }>;
    return rows.length === 1;
  }

  /** Breach-containment: flags reused token, revokes device session, deactivates push devices, logs audit & outbox. */
  async revokeOnTokenReuse(
    manager: EntityManager,
    input: {
      tokenId: string;
      sessionId: string;
      userId: string;
      role: UserRole;
      gymId: string | null;
      correlationId: string;
    },
  ): Promise<void> {
    const now = new Date();
    await manager
      .getRepository(AuthRefreshTokenEntity)
      .update({ id: input.tokenId }, { reusedAt: now });
    await manager
      .getRepository(AuthDeviceSessionEntity)
      .update({ id: input.sessionId }, { revokedAt: now });
    await manager
      .getRepository(AuthPushDeviceEntity)
      .update({ sessionId: input.sessionId }, { isActive: false });

    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: AUTH_SESSION_EVENTS.REUSE_DETECTED,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.sessionId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: {
        sessionId: input.sessionId,
        userId: input.userId,
        tokenId: input.tokenId,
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
      action: AUTH_SESSION_EVENTS.REUSE_DETECTED,
      entityType: 'auth_device_sessions',
      entityId: input.sessionId,
      oldValue: null,
      newValue: {
        revokedAt: now.toISOString(),
        reason: 'REFRESH_TOKEN_REUSE',
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }
}
