// RESPONSIBILITY: Atomic MASTER_DB write repository for admin profile update and password rotation with outbox + redacted audit.
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { maskPhone } from '@/core/utils/sanitization.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { ADMIN_PROFILE_EVENTS } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-constants/admin-profile-overview.constants';
import { AdminProfileNotFoundException } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-exceptions/admin-profile-overview.exceptions';

import type { AdminProfileRawRow } from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-types/admin-profile-overview.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository guaranteeing strict ADMIN+gym_id membership guard, session revocation, and zero secret logs. */
@Injectable()
export class AdminProfileOverviewWriteRepository {
  async updateProfile(
    manager: EntityManager,
    input: {
      userId: string;
      gymId: string;
      fullName: string;
      phone: string;
      correlationId: string;
      ipAddress: string | null;
    },
  ): Promise<AdminProfileRawRow> {
    const now = new Date();
    const existing = extractReturningRows<Record<string, unknown>>(
      await manager.query(
        `SELECT u."id", u."full_name", u."email", u."phone", u."created_at", m."role"::text AS "role", m."branch_id"
         FROM "users" u INNER JOIN "auth_user_tenant_memberships" m ON m."user_id" = u."id" AND m."gym_id" = $2::uuid AND m."role" = 'ADMIN'::"auth_user_role_enum" AND m."is_active" = true AND m."deleted_at" IS NULL
         WHERE u."id" = $1::uuid AND u."is_active" = true AND u."deleted_at" IS NULL FOR UPDATE OF u`,
        [input.userId, input.gymId],
      ),
    )[0];
    if (!existing) throw new AdminProfileNotFoundException();
    if (String(existing['full_name'] ?? '') === input.fullName && String(existing['phone'] ?? '') === input.phone) {
      return { id: String(existing['id'] ?? ''), fullName: String(existing['full_name'] ?? ''), email: String(existing['email'] ?? ''), phone: (existing['phone'] as string | null) ?? null, role: String(existing['role'] ?? 'ADMIN'), branchId: (existing['branch_id'] as string | null) ?? null, createdAt: existing['created_at'] as Date | string };
    }
    const updated = extractReturningRows<Record<string, unknown>>(
      await manager.query(
        `UPDATE "users" u
         SET "full_name" = $3, "phone" = $4, "updated_at" = $5
         FROM "auth_user_tenant_memberships" m
         WHERE u."id" = $1::uuid
           AND u."is_active" = true
           AND u."deleted_at" IS NULL
           AND m."user_id" = u."id"
           AND m."gym_id" = $2::uuid
           AND m."role" = 'ADMIN'::"auth_user_role_enum"
           AND m."is_active" = true
           AND m."deleted_at" IS NULL
         RETURNING u."id", u."full_name", u."email", u."phone", u."created_at", m."role"::text AS "role", m."branch_id"`,
        [input.userId, input.gymId, input.fullName, input.phone, now],
      ),
    )[0];
    if (!updated) throw new AdminProfileNotFoundException();

    const eventPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: ADMIN_PROFILE_EVENTS.UPDATED,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: (updated['branch_id'] as string | null) ?? null,
      aggregateId: input.userId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: {
        userId: input.userId,
        gymId: input.gymId,
        nameUpdated: true,
        phoneMasked: maskPhone(input.phone),
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(eventPayload);

    const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: (updated['branch_id'] as string | null) ?? null,
      actorId: input.userId,
      actorRole: 'ADMIN',
      action: ADMIN_PROFILE_EVENTS.UPDATED,
      entityType: 'users',
      entityId: input.userId,
      oldValue: null,
      newValue: {
        fullName: input.fullName,
        phoneMasked: maskPhone(input.phone),
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);

    return {
      id: String(updated['id'] ?? ''),
      fullName: String(updated['full_name'] ?? ''),
      email: String(updated['email'] ?? ''),
      phone: (updated['phone'] as string | null) ?? null,
      role: String(updated['role'] ?? 'ADMIN'),
      branchId: (updated['branch_id'] as string | null) ?? null,
      createdAt: updated['created_at'] as Date | string,
    };
  }

  async updatePasswordAndRevokeOtherSessions(
    manager: EntityManager,
    input: {
      userId: string;
      gymId: string;
      currentSessionId: string;
      newPasswordHash: string;
      correlationId: string;
      ipAddress: string | null;
    },
  ): Promise<number> {
    const now = new Date();
    const updatedUsers = extractReturningRows<{ id: string }>(
      await manager.query(
        `UPDATE "users"
         SET "password_hash" = $3, "updated_at" = $4
         WHERE "id" = $1::uuid
           AND "is_active" = true
           AND "deleted_at" IS NULL
           AND EXISTS (
             SELECT 1 FROM "auth_user_tenant_memberships" m
             WHERE m."user_id" = "users"."id"
               AND m."gym_id" = $2::uuid
               AND m."role" = 'ADMIN'::"auth_user_role_enum"
               AND m."is_active" = true
               AND m."deleted_at" IS NULL
           )
         RETURNING "id"`,
        [input.userId, input.gymId, input.newPasswordHash, now],
      ),
    );
    if (updatedUsers.length === 0) throw new AdminProfileNotFoundException();

    const revokedSessions = extractReturningRows<{ id: string }>(
      await manager.query(
        `UPDATE "auth_device_sessions"
         SET "revoked_at" = COALESCE("revoked_at", $3), "updated_at" = $3
         WHERE "user_id" = $1::uuid
           AND "id" <> $2::uuid
           AND "revoked_at" IS NULL
           AND "deleted_at" IS NULL
         RETURNING "id"`,
        [input.userId, input.currentSessionId, now],
      ),
    );
    const revokedIds = revokedSessions.map((r) => r.id);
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
      eventName: ADMIN_PROFILE_EVENTS.PASSWORD_UPDATED,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.userId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: {
        userId: input.userId,
        gymId: input.gymId,
        revokedOtherSessions: revokedIds.length,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(eventPayload);

    const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: null,
      actorId: input.userId,
      actorRole: 'ADMIN',
      action: ADMIN_PROFILE_EVENTS.PASSWORD_UPDATED,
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
}
