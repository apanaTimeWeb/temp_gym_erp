// RESPONSIBILITY: Executes atomic parameterized MASTER_DB writes for OTP challenges, session/token revocation, audit, and outbox (Rules 8A.1, 30, 39A, 52).
// FLOW: AuthPasswordResetOrchestratorService -> UnitOfWork -> AuthPasswordResetWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { AUTH_PASSWORD_RESET_EVENTS } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-constants/auth-password-reset-otp-recovery.constants';

import type {
  CompletePasswordResetInput,
  CreateOtpChallengeInput,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-types/auth-password-reset-otp-recovery.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/**
 * Write repository executing WET parameterized SQL against MASTER_DB tables
 * without importing sibling repositories or entities (Rule 0A.2 & Rule 39A).
 */
@Injectable()
export class AuthPasswordResetWriteRepository {
  /** Supersedes prior unconsumed challenges for the user and inserts a fresh hashed OTP challenge. */
  async replaceActiveChallenge(
    manager: EntityManager,
    input: CreateOtpChallengeInput,
  ): Promise<void> {
    const now = new Date();
    await manager.query(
      `UPDATE "auth_password_reset_challenges"
       SET "consumed_at" = $1, "updated_at" = $1
       WHERE "user_id" = $2::uuid AND "consumed_at" IS NULL AND "deleted_at" IS NULL`,
      [now, input.userId],
    );

    await manager.query(
      `INSERT INTO "auth_password_reset_challenges"
         ("user_id", "email_hash", "otp_hash", "reset_token_hash", "attempts", "expires_at", "consumed_at", "created_at", "updated_at")
       VALUES ($1::uuid, $2, $3, NULL, 0, $4, NULL, $5, $5)`,
      [input.userId, input.emailHash, input.otpHash, input.expiresAt, now],
    );
  }

  /** Marks a challenge/grant consumed so it can never be reused. */
  async consumeChallenge(manager: EntityManager, challengeId: string): Promise<void> {
    const now = new Date();
    await manager.query(
      `UPDATE "auth_password_reset_challenges"
       SET "consumed_at" = COALESCE("consumed_at", $1), "updated_at" = $1
       WHERE "id" = $2::uuid AND "deleted_at" IS NULL`,
      [now, challengeId],
    );
  }

  /** Increments failed OTP attempt counter and consumes the challenge when ceiling is reached. */
  async recordFailedOtpAttempt(
    manager: EntityManager,
    challengeId: string,
    maxAttempts: number,
  ): Promise<void> {
    const now = new Date();
    await manager.query(
      `UPDATE "auth_password_reset_challenges"
       SET "attempts" = "attempts" + 1,
           "consumed_at" = CASE WHEN "attempts" + 1 >= $2 THEN $3 ELSE "consumed_at" END,
           "updated_at" = $3
       WHERE "id" = $1::uuid AND "consumed_at" IS NULL AND "deleted_at" IS NULL`,
      [challengeId, maxAttempts, now],
    );
  }

  /** Clears the OTP hash and promotes the verified row into a short-lived single-use reset grant. */
  async promoteChallengeToGrant(
    manager: EntityManager,
    challengeId: string,
    resetTokenHash: string,
    expiresAt: Date,
  ): Promise<boolean> {
    const now = new Date();
    const raw: unknown = await manager.query(
      `UPDATE "auth_password_reset_challenges"
       SET "otp_hash" = NULL,
           "reset_token_hash" = $2,
           "expires_at" = $3,
           "updated_at" = $4
       WHERE "id" = $1::uuid AND "otp_hash" IS NOT NULL AND "consumed_at" IS NULL AND "deleted_at" IS NULL
       RETURNING "id"`,
      [challengeId, resetTokenHash, expiresAt, now],
    );
    return extractReturningRows<{ id: string }>(raw).length > 0;
  }

  /** Atomically consumes grant, updates password, revokes sessions/refresh/push devices, and writes audit + outbox. */
  async completeResetAtomically(
    manager: EntityManager,
    input: CompletePasswordResetInput,
  ): Promise<boolean> {
    const now = new Date();
    const rawConsumed: unknown = await manager.query(
      `UPDATE "auth_password_reset_challenges"
       SET "consumed_at" = $2, "reset_token_hash" = NULL, "updated_at" = $2
       WHERE "id" = $1::uuid AND "consumed_at" IS NULL AND "expires_at" > $2 AND "deleted_at" IS NULL
       RETURNING "id"`,
      [input.challengeId, now],
    );
    if (extractReturningRows<{ id: string }>(rawConsumed).length === 0) {
      return false;
    }

    const rawUsers: unknown = await manager.query(
      `UPDATE "users"
       SET "password_hash" = $2, "updated_at" = $3
       WHERE "id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
       RETURNING "id"`,
      [input.userId, input.passwordHash, now],
    );
    if (extractReturningRows<{ id: string }>(rawUsers).length === 0) {
      return false;
    }

    const rawSessions: unknown = await manager.query(
      `UPDATE "auth_device_sessions"
       SET "revoked_at" = COALESCE("revoked_at", $2), "updated_at" = $2
       WHERE "user_id" = $1::uuid AND "revoked_at" IS NULL AND "deleted_at" IS NULL
       RETURNING "id"`,
      [input.userId, now],
    );
    const revokedSessionIds = extractReturningRows<{ id: string }>(rawSessions).map((r) => r.id);

    if (revokedSessionIds.length > 0) {
      await manager.query(
        `UPDATE "auth_refresh_tokens"
         SET "rotated_at" = COALESCE("rotated_at", $2)
         WHERE "session_id" = ANY($1::uuid[]) AND "rotated_at" IS NULL`,
        [revokedSessionIds, now],
      );
    }

    await manager.query(
      `UPDATE "auth_push_devices"
       SET "is_active" = false, "updated_at" = $2
       WHERE "user_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL`,
      [input.userId, now],
    );

    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: AUTH_PASSWORD_RESET_EVENTS.PASSWORD_RESET_COMPLETED,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: input.userId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: {
        userId: input.userId,
        revokedSessionsCount: revokedSessionIds.length,
        reason: 'SELF_SERVICE_OTP_RESET',
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxPayload);

    const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: null,
      branchId: null,
      actorId: input.userId,
      actorRole: 'SELF_SERVICE',
      action: AUTH_PASSWORD_RESET_EVENTS.PASSWORD_RESET_COMPLETED,
      entityType: 'users',
      entityId: input.userId,
      oldValue: null,
      newValue: {
        passwordUpdatedAt: now.toISOString(),
        revokedSessionsCount: revokedSessionIds.length,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);

    return true;
  }
}
