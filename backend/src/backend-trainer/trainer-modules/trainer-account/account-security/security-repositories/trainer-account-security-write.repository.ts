// RESPONSIBILITY: Executes atomic MASTER_DB password rotation, session/token/push revocation, outbox, and redacted audit (Rules 8A.1, 30, 35, 39A, 52, 123).
// FLOW: Orchestrator -> UnitOfWork(MASTER_DB) -> WriteRepository -> users + sessions + refresh_tokens + push_devices + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TRAINER_SECURITY_EVENTS } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-constants/trainer-account-security.constants';
import { TrainerAccountSecurityNotFoundException } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-exceptions/trainer-account-security.exceptions';

import type { TrainerSecurityMutationScope } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-types/trainer-account-security.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const SQL_UPDATE_PASSWORD = `UPDATE "users"
SET "password_hash" = $2, "updated_at" = $3
WHERE "id" = $1::uuid
  AND "is_active" = true
  AND "deleted_at" IS NULL
  AND EXISTS (
    SELECT 1 FROM "auth_user_tenant_memberships" m
    WHERE m."user_id" = "users"."id"
      AND m."gym_id" = $4::uuid
      AND ($5::uuid IS NULL OR m."branch_id" = $5::uuid OR m."branch_id" IS NULL)
      AND m."role" = $6::auth_user_role_enum
      AND m."is_active" = true
      AND m."deleted_at" IS NULL
  )
RETURNING "id"`;

const SQL_REVOKE_OTHER_SESSIONS = `UPDATE "auth_device_sessions"
SET "revoked_at" = COALESCE("revoked_at", $3), "updated_at" = $3
WHERE "user_id" = $1::uuid
  AND "id" <> $2::uuid
  AND "revoked_at" IS NULL
  AND "deleted_at" IS NULL
RETURNING "id"`;

const SQL_ROTATE_REFRESH_TOKENS = `UPDATE "auth_refresh_tokens"
SET "rotated_at" = COALESCE("rotated_at", $2)
WHERE "session_id" = ANY($1::uuid[])
  AND "rotated_at" IS NULL`;

const SQL_DEACTIVATE_PUSH_DEVICES = `UPDATE "auth_push_devices"
SET "is_active" = false, "updated_at" = $2
WHERE "session_id" = ANY($1::uuid[])
  AND "is_active" = true
  AND "deleted_at" IS NULL`;

/** Write repository executing scoped parameterized SQL strictly on MASTER_DB (zero TENANT_DB writes). */
@Injectable()
export class TrainerAccountSecurityWriteRepository {
  /** Updates password_hash, revokes all OTHER active device sessions/tokens/push devices, and writes outbox + redacted audit. */
  async updatePasswordAndRevokeOtherSessions(
    manager: EntityManager,
    input: TrainerSecurityMutationScope & { currentSessionId: string; newPasswordHash: string },
  ): Promise<number> {
    const now = new Date();
    const updatedRaw: unknown = await manager.query(SQL_UPDATE_PASSWORD, [
      input.userId,
      input.newPasswordHash,
      now,
      input.gymId,
      input.branchId,
      UserRole.TRAINER,
    ]);
    if (extractReturningRows<{ id: string }>(updatedRaw).length === 0) {
      throw new TrainerAccountSecurityNotFoundException();
    }

    const revokedIds = await this.revokeOtherSessions(
      manager,
      input.userId,
      input.currentSessionId,
      now,
    );
    await this.recordOutboxAndAudit(manager, input, revokedIds.length, now);
    return revokedIds.length;
  }

  /** Revokes every active session except currentSessionId along with linked refresh tokens and push registrations. */
  private async revokeOtherSessions(
    manager: EntityManager,
    userId: string,
    currentSessionId: string,
    now: Date,
  ): Promise<string[]> {
    const rawRevoked: unknown = await manager.query(SQL_REVOKE_OTHER_SESSIONS, [
      userId,
      currentSessionId,
      now,
    ]);
    const ids = extractReturningRows<{ id: string }>(rawRevoked).map((row) => row.id);
    if (ids.length === 0) {
      return ids;
    }

    await manager.query(SQL_ROTATE_REFRESH_TOKENS, [ids, now]);
    await manager.query(SQL_DEACTIVATE_PUSH_DEVICES, [ids, now]);
    return ids;
  }

  /** Persists 8-field transactional outbox event and redacted immutable audit log inside the same DB transaction. */
  private async recordOutboxAndAudit(
    manager: EntityManager,
    scope: TrainerSecurityMutationScope,
    revokedOtherSessions: number,
    now: Date,
  ): Promise<void> {
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: TRAINER_SECURITY_EVENTS.PASSWORD_UPDATED,
      eventVersion: 1,
      gymId: scope.gymId,
      branchId: scope.branchId,
      aggregateId: scope.userId,
      correlationId: scope.correlationId,
      occurredAt: now,
      payload: {
        userId: scope.userId,
        revokedOtherSessions,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);

    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: scope.gymId,
      branchId: scope.branchId,
      actorId: scope.userId,
      actorRole: UserRole.TRAINER,
      action: TRAINER_SECURITY_EVENTS.PASSWORD_UPDATED,
      entityType: 'users',
      entityId: scope.userId,
      oldValue: null,
      newValue: {
        passwordChanged: true,
        revokedOtherSessions,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: scope.correlationId,
      ipAddress: scope.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
