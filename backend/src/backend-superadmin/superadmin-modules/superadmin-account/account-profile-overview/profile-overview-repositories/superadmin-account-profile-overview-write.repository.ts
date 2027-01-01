// RESPONSIBILITY: Executes atomic profile updates, export-job outbox emission, and redacted audit logs (Rules 8A.1, 30, 35, 39A, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { maskPhone } from '@/core/utils/sanitization.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SUPERADMIN_ACCOUNT_PROFILE_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-constants/superadmin-account-profile-overview.constants';
import { SuperadminAccountProfileNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-exceptions/superadmin-account-profile-overview.exceptions';

import type { UpdateSuperadminProfilePersistenceInput } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-types/superadmin-account-profile-overview.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository owning platform_superadmin_profiles mutations and WET updates to users (zero sibling imports). */
@Injectable()
export class SuperadminAccountProfileOverviewWriteRepository {
  /** Atomically updates users.full_name/phone, upserts platform_superadmin_profiles, and logs outbox + redacted audit. */
  async updateProfile(
    manager: EntityManager,
    input: UpdateSuperadminProfilePersistenceInput,
  ): Promise<void> {
    const now = new Date();
    const previousRows = (await manager.query(
      `SELECT u."phone", p."timezone", p."language"
       FROM "users" u
       INNER JOIN "auth_user_tenant_memberships" m
         ON m."user_id" = u."id"
        AND m."role" = 'SUPERADMIN'
        AND m."is_active" = true
        AND m."deleted_at" IS NULL
       LEFT JOIN "platform_superadmin_profiles" p
         ON p."user_id" = u."id"
        AND p."deleted_at" IS NULL
       WHERE u."id" = $1
         AND u."is_active" = true
         AND u."deleted_at" IS NULL
       LIMIT 1`,
      [input.userId],
    )) as Array<{ phone: string | null; timezone: string | null; language: string | null }>;
    const previous = previousRows[0];
    if (!previous) {
      throw new SuperadminAccountProfileNotFoundException();
    }

    const rawUpdatedUsers: unknown = await manager.query(
      `UPDATE "users"
       SET "full_name" = $2, "phone" = $3, "updated_at" = $4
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
      [input.userId, input.name, input.phone, now],
    );
    const updatedUsers = extractReturningRows<{ id: string }>(rawUpdatedUsers);

    if (updatedUsers.length === 0) {
      throw new SuperadminAccountProfileNotFoundException();
    }

    await manager.query(
      `INSERT INTO "platform_superadmin_profiles" ("user_id", "timezone", "language", "updated_at")
       VALUES ($1, COALESCE($2, 'Asia/Kolkata'), COALESCE($3, 'en'), $4)
       ON CONFLICT ("user_id") WHERE "deleted_at" IS NULL
       DO UPDATE SET
         "timezone" = COALESCE($2, "platform_superadmin_profiles"."timezone"),
         "language" = COALESCE($3, "platform_superadmin_profiles"."language"),
         "updated_at" = $4`,
      [input.userId, input.timezone ?? null, input.language ?? null, now],
    );

    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: SUPERADMIN_ACCOUNT_PROFILE_EVENTS.PROFILE_UPDATED,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: input.userId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: {
        userId: input.userId,
        timezone: input.timezone ?? null,
        language: input.language ?? null,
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
      actorRole: 'SUPERADMIN',
      action: SUPERADMIN_ACCOUNT_PROFILE_EVENTS.PROFILE_UPDATED,
      entityType: 'platform_superadmin_profiles',
      entityId: input.userId,
      oldValue: {
        phoneMasked: previous.phone ? maskPhone(previous.phone) : null,
        timezone: previous.timezone ?? null,
        language: previous.language ?? null,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: {
        phoneMasked: maskPhone(input.phone),
        timezone: input.timezone ?? previous.timezone ?? null,
        language: input.language ?? previous.language ?? null,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }

  /** Appends async full-data export request event and audit record inside the same MASTER_DB transaction. */
  async enqueueDataExportRequest(
    manager: EntityManager,
    input: { userId: string; correlationId: string; ipAddress: string | null },
  ): Promise<void> {
    const activeRows = (await manager.query(
      `SELECT u."id"
       FROM "users" u
       INNER JOIN "auth_user_tenant_memberships" m
         ON m."user_id" = u."id"
        AND m."role" = 'SUPERADMIN'
        AND m."is_active" = true
        AND m."deleted_at" IS NULL
       WHERE u."id" = $1
         AND u."is_active" = true
         AND u."deleted_at" IS NULL
       LIMIT 1`,
      [input.userId],
    )) as Array<{ id: string }>;
    if (activeRows.length === 0) {
      throw new SuperadminAccountProfileNotFoundException();
    }

    const now = new Date();
    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: SUPERADMIN_ACCOUNT_PROFILE_EVENTS.EXPORT_REQUESTED,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: input.userId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: {
        userId: input.userId,
        format: 'ZIP_CSV',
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
      actorRole: 'SUPERADMIN',
      action: SUPERADMIN_ACCOUNT_PROFILE_EVENTS.EXPORT_REQUESTED,
      entityType: 'platform_superadmin_profiles',
      entityId: input.userId,
      oldValue: null,
      newValue: {
        format: 'ZIP_CSV',
        requestedAt: now.toISOString(),
      } as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }
}
