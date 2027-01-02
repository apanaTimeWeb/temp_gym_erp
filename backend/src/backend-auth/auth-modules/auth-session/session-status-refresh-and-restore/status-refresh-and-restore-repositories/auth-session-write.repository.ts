// RESPONSIBILITY: Executes atomic refresh-token rotation, reuse-breach revocation, audit log, and outbox writes (Rules 8A.1, 30, 52, 99, 123).
// FLOW: RefreshOrchestrator -> UnitOfWork -> AuthSessionWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { AUTH_SESSION_EVENTS } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-constants/auth-session-status-refresh-and-restore.constants';
import { AuthSessionRefreshRejectedException } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-exceptions/auth-session-status-refresh-and-restore.exceptions';
import { AuthDeviceSessionEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-device-session.entity';
import { AuthPushDeviceEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-push-device.entity';
import { AuthRefreshTokenEntity } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-refresh-token.entity';

import type { UserRole } from '@/core/constants/auth.roles.constants';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository owning refresh rotation and breach-containment revocation (Rule 52). */
@Injectable()
export class AuthSessionWriteRepository {
  /** Atomically marks the prior unrotated refresh token rotated and inserts its successor hash. */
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
    const updateResult = await tokenRepo.update(
      { id: input.oldTokenId, rotatedAt: IsNull() },
      { rotatedAt: new Date() },
    );
    if (updateResult.affected === 0) {
      throw new AuthSessionRefreshRejectedException();
    }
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
   * Appends a successor hashed token atomically only if the session is still active (Rule 70 & Rule 103, zero TOCTOU race).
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
    const rawRows: unknown = await manager.query(
      `INSERT INTO "auth_refresh_tokens" ("session_id", "token_family_id", "token_hash", "expires_at")
       SELECT $1, $2, $3, $4
       WHERE EXISTS (
         SELECT 1 FROM "auth_device_sessions"
         WHERE "id" = $1 AND "revoked_at" IS NULL AND "deleted_at" IS NULL
       )
       RETURNING "id"`,
      [input.sessionId, input.tokenFamilyId, input.newTokenHash, input.newExpiresAt],
    );
    return extractReturningRows<{ id: string }>(rawRows).length === 1;
  }

  /** Breach-containment: flags reused token, revokes user-scoped device session, deactivates push devices, logs audit & outbox. */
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
      .update({ id: input.sessionId, userId: input.userId }, { revokedAt: now });
    await manager
      .getRepository(AuthPushDeviceEntity)
      .update({ sessionId: input.sessionId, userId: input.userId }, { isActive: false });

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

  /** Persists switched active gym/branch/role on the device session, rotates refresh tokens, and logs outbox event. */
  async switchSessionContext(
    manager: EntityManager,
    input: {
      sessionId: string;
      userId: string;
      gymId: string;
      branchId: string | null;
      role: UserRole;
      tokenFamilyId: string;
      newTokenHash: string;
      newExpiresAt: Date;
      correlationId: string;
    },
  ): Promise<void> {
    const now = new Date();
    await manager.query(
      `UPDATE "auth_device_sessions"
       SET "active_gym_id" = $3::uuid, "active_branch_id" = $4::uuid, "active_role" = $5, "updated_at" = now()
       WHERE "id" = $1::uuid AND "user_id" = $2::uuid AND "revoked_at" IS NULL AND "deleted_at" IS NULL`,
      [input.sessionId, input.userId, input.gymId, input.branchId, input.role],
    );
    await manager.query(
      `UPDATE "auth_refresh_tokens"
       SET "rotated_at" = COALESCE("rotated_at", now())
       WHERE "session_id" = $1::uuid AND "rotated_at" IS NULL`,
      [input.sessionId],
    );
    await manager.getRepository(AuthRefreshTokenEntity).insert({
      sessionId: input.sessionId,
      tokenFamilyId: input.tokenFamilyId,
      tokenHash: input.newTokenHash,
      expiresAt: input.newExpiresAt,
      rotatedAt: null,
      reusedAt: null,
    });
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: AUTH_SESSION_EVENTS.CONTEXT_SWITCHED,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.sessionId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: {
        sessionId: input.sessionId,
        userId: input.userId,
        gymId: input.gymId,
        branchId: input.branchId,
        role: input.role,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);
  }
}
