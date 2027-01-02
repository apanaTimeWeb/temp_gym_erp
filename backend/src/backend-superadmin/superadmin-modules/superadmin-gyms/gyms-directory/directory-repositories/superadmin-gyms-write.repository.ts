// RESPONSIBILITY: Executes atomic writes for platform_gyms, lifecycle events, audit logs, and outbox (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminGymsWriteRepository -> MASTER_DB.

import { ConflictException, HttpStatus, Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SuperadminGymMapper } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-mappers/superadmin-gym.mapper';
import { PlatformGymLifecycleEventEntity } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/platform-gym-lifecycle-event.entity';
import { PlatformGymEntity } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/platform-gym.entity';

import type { SuperadminGymDomain } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-domain/superadmin-gym.domain';
import type { CreatePlatformGymPersistenceInput } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-types/superadmin-gyms-directory.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface AuditAndEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly payload: Record<string, unknown>;
}

/** Intention-revealing write repository for MASTER_DB.platform_gyms (Rule 99). */
@Injectable()
export class SuperadminGymsWriteRepository {
  /** Inserts a new tenant row and returns mapped domain object. */
  async createGym(
    manager: EntityManager,
    input: CreatePlatformGymPersistenceInput,
  ): Promise<SuperadminGymDomain> {
    const repo = manager.getRepository(PlatformGymEntity);
    const saved = await repo.save(repo.create(input));
    return SuperadminGymMapper.toDomain(saved);
  }

  /** Updates mutable fields inside an active transaction and returns reloaded entity. */
  async updateGymFields(
    manager: EntityManager,
    gymId: string,
    patch: QueryDeepPartialEntity<PlatformGymEntity>,
  ): Promise<SuperadminGymDomain | null> {
    const repo = manager.getRepository(PlatformGymEntity);
    await repo.update({ id: gymId }, patch);
    const reloaded = await repo.findOne({ where: { id: gymId } });
    return reloaded ? SuperadminGymMapper.toDomain(reloaded) : null;
  }

  /** Atomically transitions provisioning_status using a WHERE CAS guard so concurrent callers cannot double-transition (Rule 39). */
  async transitionProvisioningStatusCas(
    manager: EntityManager,
    gymId: string,
    expectedFromStatus: PlatformGymEntity['provisioningStatus'],
    targetStatus: PlatformGymEntity['provisioningStatus'],
  ): Promise<SuperadminGymDomain | null> {
    const repo = manager.getRepository(PlatformGymEntity);
    const result = await repo
      .createQueryBuilder()
      .update(PlatformGymEntity)
      .set({ provisioningStatus: targetStatus, updatedAt: new Date() })
      .where('id = :gymId AND provisioning_status = :expectedFrom AND deleted_at IS NULL', {
        gymId,
        expectedFrom: expectedFromStatus,
      })
      .execute();
    if (!result.affected) {
      return null;
    }
    const reloaded = await repo.findOne({ where: { id: gymId } });
    return reloaded ? SuperadminGymMapper.toDomain(reloaded) : null;
  }

  /** Creates an initial owner ADMIN account and membership atomically during gym creation (never clobbers existing email). */
  async createOwnerAdminAccount(
    manager: EntityManager,
    input: { gymId: string; email: string; fullName: string; passwordHash: string },
  ): Promise<string> {
    const existingUsers = (await manager.query(
      `SELECT "id" FROM "users" WHERE LOWER("email") = LOWER($1) AND "deleted_at" IS NULL LIMIT 1`,
      [input.email],
    )) as Array<{ id: string }>;
    if (existingUsers.length > 0) {
      throw new ConflictException({
        message: 'An account with this owner email already exists.',
        error: 'CONFLICT',
        errorCode: 'GYMS.OWNER_EMAIL.DUPLICATE',
        statusCode: HttpStatus.CONFLICT,
      });
    }
    const userId = generateUuidV4();
    await manager.query(
      `INSERT INTO "users" ("id", "email", "password_hash", "full_name", "is_active", "mfa_enabled")
       VALUES ($1::uuid, LOWER($2), $3, $4, true, false)`,
      [userId, input.email, input.passwordHash, input.fullName],
    );
    await manager.query(
      `INSERT INTO "auth_user_tenant_memberships" ("id", "user_id", "gym_id", "branch_id", "role", "perm_version", "is_primary", "is_active")
       VALUES ($1::uuid, $2::uuid, $3::uuid, NULL, 'ADMIN', 1, true, true)`,
      [generateUuidV4(), userId, input.gymId],
    );
    return userId;
  }

  /** Updates expires_at on active/trial/past-due SaaS subscription rows when plan expiry is edited. */
  async updateActiveSubscriptionExpiry(
    manager: EntityManager,
    gymId: string,
    expiresAt: Date,
  ): Promise<number> {
    const result = (await manager.query(
      `UPDATE "platform_saas_subscriptions"
       SET "expires_at" = $2, "updated_at" = now()
       WHERE "gym_id" = $1::uuid
         AND "deleted_at" IS NULL
         AND "status" IN ('ACTIVE', 'TRIAL', 'PAST_DUE')`,
      [gymId, expiresAt],
    )) as [unknown, number] | { rowCount?: number };
    if (Array.isArray(result)) return Number(result[1] ?? 0);
    return Number(result?.rowCount ?? 0);
  }

  /** Creates initial platform_saas_subscriptions (and ISSUED invoice for paid starts) atomically on gym onboarding. */
  async provisionOnboardingSubscriptionAndInvoice(
    manager: EntityManager,
    input: {
      gymId: string;
      planIdentifier: string;
      isTrial: boolean;
      trialEndsAt: Date | null;
      billingCycle: 'MONTHLY' | 'ANNUAL';
    },
  ): Promise<{ subscriptionId: string | null; invoiceId: string | null; invoiceNumber: string | null; planName: string | null }> {
    const planRaw: unknown = await manager.query(
      `SELECT "id", "name", "price_minor", "price_annual_minor", "currency", "billing_cycle"
       FROM "platform_saas_plans"
       WHERE "deleted_at" IS NULL AND "is_active" = true
         AND ("id"::text = $1 OR UPPER("code") = UPPER($1) OR UPPER("name") = UPPER($1))
       LIMIT 1`,
      [input.planIdentifier.trim()],
    );
    const plan = extractReturningRows<{
      id: string; name: string; price_minor: string | number; price_annual_minor: string | number; currency: string; billing_cycle: 'MONTHLY' | 'ANNUAL';
    }>(planRaw)[0];
    if (!plan) {
      return { subscriptionId: null, invoiceId: null, invoiceNumber: null, planName: null };
    }

    const now = new Date();
    const isAnnual = input.billingCycle === 'ANNUAL' || plan.billing_cycle === 'ANNUAL';
    const planPriceMinor = Number(
      isAnnual && Number(plan.price_annual_minor) > 0 ? plan.price_annual_minor : plan.price_minor,
    );
    const amountMinor = input.isTrial ? 0 : planPriceMinor;
    const expiresAt = input.isTrial
      ? (input.trialEndsAt ?? new Date(now.getTime() + 14 * 86_400_000))
      : new Date(now.getTime() + (isAnnual ? 365 : 30) * 86_400_000);
    const status = input.isTrial ? 'TRIAL' : 'ACTIVE';
    const currency = plan.currency || 'INR';

    const subscriptionId = generateUuidV4();
    await manager.query(
      `INSERT INTO "platform_saas_subscriptions"
         ("id", "gym_id", "plan_id", "status", "auto_renew", "starts_at", "expires_at", "amount_minor", "currency")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::plat_saas_sub_status_enum, true, $5, $6, $7::integer, $8)`,
      [subscriptionId, input.gymId, plan.id, status, now, expiresAt, amountMinor, currency],
    );

    let invoiceId: string | null = null;
    let invoiceNumber: string | null = null;
    if (!input.isTrial && amountMinor > 0) {
      invoiceId = generateUuidV4();
      invoiceNumber = `SAAS-ONB-${generateUuidV4().slice(0, 8).toUpperCase()}`;
      const dueAt = new Date(now.getTime() + 7 * 86_400_000);
      await manager.query(
        `INSERT INTO "platform_saas_invoices"
           ("id", "gym_id", "subscription_id", "invoice_number", "subtotal_minor", "discount_minor", "tax_minor", "total_minor",
            "currency", "status", "invoice_type", "plan_name", "notes", "issued_at", "due_at")
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::bigint, 0, 0, $5::bigint,
                 $6, 'ISSUED'::plat_saas_inv_status_enum, 'RECURRING'::plat_saas_inv_type_enum, $7, $8, $9, $10)`,
        [invoiceId, input.gymId, subscriptionId, invoiceNumber, amountMinor, currency, plan.name, 'Initial onboarding invoice', now, dueAt],
      );
    }
    return { subscriptionId, invoiceId, invoiceNumber, planName: plan.name };
  }

  /** Resets the active owner ADMIN user password and revokes active device sessions/refresh tokens atomically. */
  async resetOwnerAdminPassword(
    manager: EntityManager,
    gymId: string,
    passwordHash: string,
  ): Promise<string | null> {
    const owners = (await manager.query(
      `SELECT u."id"
       FROM "auth_user_tenant_memberships" m
       INNER JOIN "users" u ON u."id" = m."user_id"
       WHERE m."gym_id" = $1::uuid
         AND m."role" = 'ADMIN'
         AND m."is_active" = true
         AND m."deleted_at" IS NULL
         AND u."is_active" = true
         AND u."deleted_at" IS NULL
       ORDER BY m."is_primary" DESC, m."created_at" ASC
       LIMIT 1`,
      [gymId],
    )) as Array<{ id: string }>;
    const ownerUserId = owners[0]?.id;
    if (!ownerUserId) return null;

    await manager.query(
      `UPDATE "users" SET "password_hash" = $2, "updated_at" = now() WHERE "id" = $1::uuid`,
      [ownerUserId, passwordHash],
    );
    await manager.query(
      `UPDATE "auth_refresh_tokens"
       SET "rotated_at" = now()
       WHERE "rotated_at" IS NULL
         AND "session_id" IN (
           SELECT "id" FROM "auth_device_sessions" WHERE "user_id" = $1::uuid AND "revoked_at" IS NULL
         )`,
      [ownerUserId],
    );
    await manager.query(
      `UPDATE "auth_device_sessions"
       SET "revoked_at" = now()
       WHERE "user_id" = $1::uuid AND "revoked_at" IS NULL`,
      [ownerUserId],
    );
    return ownerUserId;
  }

  /** Soft-deletes an active gym atomically and cascades revocation across active MASTER_DB children (Rule 0G, 29). */
  async softDeleteGym(manager: EntityManager, gymId: string): Promise<boolean> {
    const result = await manager
      .getRepository(PlatformGymEntity)
      .createQueryBuilder()
      .update(PlatformGymEntity)
      .set({
        deletedAt: new Date(),
        accessStatus: 'INACTIVE' as PlatformGymEntity['accessStatus'],
        subscriptionState: 'CANCELLED' as PlatformGymEntity['subscriptionState'],
        updatedAt: new Date(),
      })
      .where('id = :gymId AND deleted_at IS NULL', { gymId })
      .execute();
    if (!result.affected) {
      return false;
    }

    await manager.query(
      `UPDATE "platform_saas_subscriptions"
       SET "status" = 'CANCELLED'::plat_saas_sub_status_enum,
           "auto_renew" = false,
           "deleted_at" = now(),
           "updated_at" = now()
       WHERE "gym_id" = $1::uuid
         AND "deleted_at" IS NULL
         AND "status" IN ('TRIAL', 'ACTIVE', 'PAST_DUE')`,
      [gymId],
    );
    await manager.query(
      `UPDATE "platform_impersonation_sessions"
       SET "ended_at" = now(), "exit_reason" = 'GYM_DELETED', "updated_at" = now()
       WHERE "target_gym_id" = $1::uuid AND "ended_at" IS NULL`,
      [gymId],
    );
    await manager.query(
      `UPDATE "platform_integration_api_keys"
       SET "revoked_at" = COALESCE("revoked_at", now()), "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`,
      [gymId],
    );
    await manager.query(
      `UPDATE "platform_custom_domains"
       SET "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`,
      [gymId],
    );
    await manager.query(
      `UPDATE "auth_push_devices"
       SET "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`,
      [gymId],
    );

    const revokedUsersRaw: unknown = await manager.query(
      `UPDATE "auth_user_tenant_memberships"
       SET "is_active" = false, "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL
       RETURNING "user_id"`,
      [gymId],
    );
    const revokedUsers = extractReturningRows<{ user_id: string }>(revokedUsersRaw);

    const userIds = Array.from(new Set(revokedUsers.map((r) => r.user_id).filter(Boolean)));
    if (userIds.length > 0) {
      await manager.query(
        `UPDATE "auth_refresh_tokens"
         SET "rotated_at" = now()
         WHERE "rotated_at" IS NULL
           AND "session_id" IN (
             SELECT s."id" FROM "auth_device_sessions" s
             WHERE s."user_id" = ANY($1::uuid[])
               AND s."revoked_at" IS NULL
               AND NOT EXISTS (
                 SELECT 1 FROM "auth_user_tenant_memberships" m
                 WHERE m."user_id" = s."user_id" AND m."is_active" = true AND m."deleted_at" IS NULL
               )
           )`,
        [userIds],
      );
      await manager.query(
        `UPDATE "auth_device_sessions" s
         SET "revoked_at" = now(), "updated_at" = now()
         WHERE s."user_id" = ANY($1::uuid[])
           AND s."revoked_at" IS NULL
           AND NOT EXISTS (
             SELECT 1 FROM "auth_user_tenant_memberships" m
             WHERE m."user_id" = s."user_id" AND m."is_active" = true AND m."deleted_at" IS NULL
           )`,
        [userIds],
      );
    }
    return true;
  }

  /** Appends an immutable record to platform_gym_lifecycle_events (Rule 39). */
  async appendLifecycleEvent(
    manager: EntityManager,
    input: {
      gymId: string;
      eventType: string;
      fromValue: string | null;
      toValue: string;
      reason: string | null;
      note: string | null;
      actorId: string;
      actorName: string;
      attemptId?: string | null;
    },
  ): Promise<void> {
    const payload: QueryDeepPartialEntity<PlatformGymLifecycleEventEntity> = {
      gymId: input.gymId,
      eventType: input.eventType,
      fromValue: input.fromValue,
      toValue: input.toValue,
      reason: input.reason,
      note: input.note,
      actorId: input.actorId,
      actorName: input.actorName,
      attemptId: input.attemptId ?? null,
    };
    await manager.getRepository(PlatformGymLifecycleEventEntity).insert(payload);
  }

  /** Writes transactional outbox event and redacted immutable audit log atomically (Rules 8A.1 & 30). */
  async recordEventAndAudit(manager: EntityManager, input: AuditAndEventInput): Promise<void> {
    const now = new Date();
    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.gymId,
      correlationId: input.correlationId,
      occurredAt: now,
      payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxPayload);

    const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: 'platform_gyms',
      entityId: input.gymId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }
}
