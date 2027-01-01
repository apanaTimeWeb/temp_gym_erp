// RESPONSIBILITY: Executes atomic MASTER_DB profile updates and password rotations with outbox + redacted audit (Rules 8A.1, 30, 35, 39A, 52).
// FLOW: Orchestrator -> UnitOfWork(MASTER_DB) -> WriteRepository -> users + sessions + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { maskPhone } from '@/core/utils/sanitization.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MANAGER_PROFILE_EVENTS } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-constants/manager-profile-and-security.constants';
import { ManagerProfileNotFoundException } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-exceptions/manager-profile-and-security.exceptions';

import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface ScopeInput {
  userId: string;
  gymId: string;
  branchId: string;
  correlationId: string;
  ipAddress: string | null;
}

/** Write repository executing scoped parameterized SQL strictly on MASTER_DB (zero TENANT_DB writes). */
@Injectable()
export class ManagerProfileAndSecurityWriteRepository {
  /** Updates full_name and phone for active MANAGER user and records outbox + redacted audit atomically. */
  async updateProfile(
    manager: EntityManager,
    input: ScopeInput & { fullName: string; phone: string },
  ): Promise<string> {
    const now = new Date();
    const prevRows = (await manager.query(
      `SELECT u."full_name", u."phone" FROM "users" u
       WHERE u."id" = $1::uuid AND u."is_active" = true AND u."deleted_at" IS NULL
         AND EXISTS (
           SELECT 1 FROM "auth_user_tenant_memberships" m
           WHERE m."user_id" = u."id" AND m."gym_id" = $2::uuid
             AND (m."branch_id" = $3::uuid OR m."branch_id" IS NULL)
             AND m."role" = $4 AND m."is_active" = true AND m."deleted_at" IS NULL
         )
       FOR UPDATE`,
      [input.userId, input.gymId, input.branchId, UserRole.MANAGER],
    )) as Array<{ full_name: string; phone: string | null }>;

    if (!prevRows[0]) throw new ManagerProfileNotFoundException();
    if (prevRows[0].full_name === input.fullName && (prevRows[0].phone ?? '') === input.phone) {
      return now.toISOString();
    }

    const updatedRaw: unknown = await manager.query(
      `UPDATE "users" SET "full_name" = $2, "phone" = $3, "updated_at" = $4
       WHERE "id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
       RETURNING "id"`,
      [input.userId, input.fullName, input.phone, now],
    );
    if (extractReturningRows<{ id: string }>(updatedRaw).length === 0) {
      throw new ManagerProfileNotFoundException();
    }

    await this.recordEventAndAudit(manager, {
      eventName: MANAGER_PROFILE_EVENTS.PROFILE_UPDATED,
      now,
      scope: input,
      eventPayload: { userId: input.userId, fieldsChanged: ['name', 'phone'] },
      oldValue: { name: prevRows[0].full_name, phone: prevRows[0].phone ? maskPhone(prevRows[0].phone) : null },
      newValue: { name: input.fullName, phone: maskPhone(input.phone) },
    });
    return now.toISOString();
  }

  /** Updates password_hash, revokes all OTHER active device sessions/tokens/push devices, and writes outbox + audit. */
  async updatePasswordAndRevokeOtherSessions(
    manager: EntityManager,
    input: ScopeInput & { currentSessionId: string; newPasswordHash: string },
  ): Promise<number> {
    const now = new Date();
    const updatedRaw: unknown = await manager.query(
      `UPDATE "users" SET "password_hash" = $2, "updated_at" = $3
       WHERE "id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
         AND EXISTS (
           SELECT 1 FROM "auth_user_tenant_memberships" m
           WHERE m."user_id" = "users"."id" AND m."gym_id" = $4::uuid
             AND (m."branch_id" = $5::uuid OR m."branch_id" IS NULL)
             AND m."role" = $6 AND m."is_active" = true AND m."deleted_at" IS NULL
         )
       RETURNING "id"`,
      [input.userId, input.newPasswordHash, now, input.gymId, input.branchId, UserRole.MANAGER],
    );
    if (extractReturningRows<{ id: string }>(updatedRaw).length === 0) {
      throw new ManagerProfileNotFoundException();
    }

    const revokedIds = await this.revokeOtherSessions(manager, input.userId, input.currentSessionId, now);
    await this.recordEventAndAudit(manager, {
      eventName: MANAGER_PROFILE_EVENTS.PASSWORD_UPDATED,
      now,
      scope: input,
      eventPayload: { userId: input.userId, revokedOtherSessions: revokedIds.length },
      oldValue: null,
      newValue: { passwordChanged: true, revokedOtherSessions: revokedIds.length },
    });
    return revokedIds.length;
  }

  private async revokeOtherSessions(
    manager: EntityManager,
    userId: string,
    currentSessionId: string,
    now: Date,
  ): Promise<string[]> {
    const rawRevoked: unknown = await manager.query(
      `UPDATE "auth_device_sessions"
       SET "revoked_at" = COALESCE("revoked_at", $3), "updated_at" = $3
       WHERE "user_id" = $1::uuid AND "id" <> $2::uuid
         AND "revoked_at" IS NULL AND "deleted_at" IS NULL
       RETURNING "id"`,
      [userId, currentSessionId, now],
    );
    const ids = extractReturningRows<{ id: string }>(rawRevoked).map((row) => row.id);
    if (ids.length === 0) return ids;

    await manager.query(
      `UPDATE "auth_refresh_tokens" SET "rotated_at" = COALESCE("rotated_at", $2)
       WHERE "session_id" = ANY($1::uuid[]) AND "rotated_at" IS NULL`,
      [ids, now],
    );
    await manager.query(
      `UPDATE "auth_push_devices" SET "is_active" = false, "updated_at" = $2
       WHERE "session_id" = ANY($1::uuid[]) AND "is_active" = true AND "deleted_at" IS NULL`,
      [ids, now],
    );
    return ids;
  }

  private async recordEventAndAudit(
    manager: EntityManager,
    data: {
      eventName: string;
      now: Date;
      scope: ScopeInput;
      eventPayload: Record<string, unknown>;
      oldValue: Record<string, unknown> | null;
      newValue: Record<string, unknown>;
    },
  ): Promise<void> {
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: data.eventName,
      eventVersion: 1,
      gymId: data.scope.gymId,
      branchId: data.scope.branchId,
      aggregateId: data.scope.userId,
      correlationId: data.scope.correlationId,
      occurredAt: data.now,
      payload: data.eventPayload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);

    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: data.scope.gymId,
      branchId: data.scope.branchId,
      actorId: data.scope.userId,
      actorRole: UserRole.MANAGER,
      action: data.eventName,
      entityType: 'users',
      entityId: data.scope.userId,
      oldValue: data.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: data.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: data.scope.correlationId,
      ipAddress: data.scope.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
