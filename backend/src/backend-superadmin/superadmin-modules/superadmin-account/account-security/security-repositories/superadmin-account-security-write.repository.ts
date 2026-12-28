// RESPONSIBILITY: Executes atomic password rotation (revoking other sessions) and 2FA toggle with outbox & redacted audit (Rules 8A.1, 30, 35, 39A, 52).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SUPERADMIN_ACCOUNT_SECURITY_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-constants/superadmin-account-security.constants';
import { SuperadminAccountSecurityNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-exceptions/superadmin-account-security.exceptions';

import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing WET parameterized SQL against MASTER_DB auth/user tables (zero sibling imports). */
@Injectable()
export class SuperadminAccountSecurityWriteRepository {
  /** Updates password hash, revokes all OTHER active device sessions/tokens/push devices, and records outbox + audit. */
  async updatePasswordAndRevokeOtherSessions(
    manager: EntityManager,
    input: {
      userId: string;
      currentSessionId: string;
      newPasswordHash: string;
      correlationId: string;
      ipAddress: string | null;
    },
  ): Promise<number> {
    const now = new Date();
    const rawUpdatedUsers: unknown = await manager.query(
      `UPDATE "users"
       SET "password_hash" = $2, "updated_at" = $3
       WHERE "id" = $1
         AND "is_active" = true
         AND "deleted_at" IS NULL
         AND EXISTS (
           SELECT 1 FROM "auth_user_tenant_memberships" m
           WHERE m."user_id" = "users"."id"
             AND m."role" = 'SUPERADMIN'
             AND m."is_active" = true
             AND m."deleted_at" IS NULL
         )
       RETURNING "id"`,
      [input.userId, input.newPasswordHash, now],
    );
    const updatedUsers = extractReturningRows<{ id: string }>(rawUpdatedUsers);

    if (updatedUsers.length === 0) {
      throw new SuperadminAccountSecurityNotFoundException();
    }

    const rawRevokedSessions: unknown = await manager.query(
      `UPDATE "auth_device_sessions"
       SET "revoked_at" = COALESCE("revoked_at", $3), "updated_at" = $3
       WHERE "user_id" = $1
         AND "id" <> $2
         AND "revoked_at" IS NULL
         AND "deleted_at" IS NULL
       RETURNING "id"`,
      [input.userId, input.currentSessionId, now],
    );
    const revokedSessions = extractReturningRows<{ id: string }>(rawRevokedSessions);

    const revokedIds = revokedSessions.map((row) => row.id);
    if (revokedIds.length > 0) {
      await manager.query(
        `UPDATE "auth_refresh_tokens"
         SET "rotated_at" = COALESCE("rotated_at", $2)
         WHERE "session_id" = ANY($1::uuid[]) AND "rotated_at" IS NULL`,
        [revokedIds, now],
      );
      await manager.query(
        `UPDATE "auth_push_devices"
         SET "is_active" = false, "updated_at" = $2
         WHERE "session_id" = ANY($1::uuid[]) AND "is_active" = true AND "deleted_at" IS NULL`,
        [revokedIds, now],
      );
    }

    const eventPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: SUPERADMIN_ACCOUNT_SECURITY_EVENTS.PASSWORD_UPDATED,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: input.userId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: {
        userId: input.userId,
        revokedOtherSessions: revokedIds.length,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(eventPayload);

    const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: null,
      branchId: null,
      actorId: input.userId,
      actorRole: 'SUPERADMIN',
      action: SUPERADMIN_ACCOUNT_SECURITY_EVENTS.PASSWORD_UPDATED,
      entityType: 'users',
      entityId: input.userId,
      oldValue: null,
      newValue: {
        passwordChanged: true,
        revokedOtherSessions: revokedIds.length,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);

    return revokedIds.length;
  }

  /** Toggles mfa_enabled (clearing encrypted secret when disabling) and records redacted outbox + audit. */
  async updateTwoFactorFlag(
    manager: EntityManager,
    input: {
      userId: string;
      enabled: boolean;
      previousEnabled: boolean;
      correlationId: string;
      ipAddress: string | null;
    },
  ): Promise<void> {
    const now = new Date();
    const rawUpdatedUsers: unknown = await manager.query(
      `UPDATE "users"
       SET "mfa_enabled" = $2,
           "mfa_secret_encrypted" = CASE WHEN $2 = false THEN NULL ELSE "mfa_secret_encrypted" END,
           "updated_at" = $3
       WHERE "id" = $1
         AND "is_active" = true
         AND "deleted_at" IS NULL
         AND EXISTS (
           SELECT 1 FROM "auth_user_tenant_memberships" m
           WHERE m."user_id" = "users"."id"
             AND m."role" = 'SUPERADMIN'
             AND m."is_active" = true
             AND m."deleted_at" IS NULL
         )
       RETURNING "id"`,
      [input.userId, input.enabled, now],
    );
    const updatedUsers = extractReturningRows<{ id: string }>(rawUpdatedUsers);

    if (updatedUsers.length === 0) {
      throw new SuperadminAccountSecurityNotFoundException();
    }

    const eventPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: SUPERADMIN_ACCOUNT_SECURITY_EVENTS.TWO_FACTOR_UPDATED,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: input.userId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: {
        userId: input.userId,
        twoFactorEnabled: input.enabled,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(eventPayload);

    const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: null,
      branchId: null,
      actorId: input.userId,
      actorRole: 'SUPERADMIN',
      action: SUPERADMIN_ACCOUNT_SECURITY_EVENTS.TWO_FACTOR_UPDATED,
      entityType: 'users',
      entityId: input.userId,
      oldValue: {
        twoFactorEnabled: input.previousEnabled,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: {
        twoFactorEnabled: input.enabled,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }
}
