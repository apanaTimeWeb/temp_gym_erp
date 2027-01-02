// RESPONSIBILITY: Lists, approves, and rejects tenant SaaS plan upgrade requests atomically in MASTER_DB (Rules 8B, 30, 50, 95, 103, 122).
// FLOW: QueryController/CommandController -> SuperadminBillingPlanUpgradesService -> UnitOfWork(FOR UPDATE) -> MASTER_DB.

import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  SUPERADMIN_PLANS_ERROR_CODES,
  SUPERADMIN_PLANS_EVENTS,
  SUPERADMIN_PLANS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';
import {
  SuperadminPlanConflictException,
  SuperadminPlanNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';

import type {
  SuperadminUpgradeApproveDto,
  SuperadminUpgradeRejectDto,
  SuperadminUpgradeRequestsQueryDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-upgrade.dto';
import type {
  UpgradeRequestDecisionResult,
  UpgradeRequestWireItem,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';
import type { IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface RawUpgradeRow {
  id: string;
  gym_id: string;
  gym_name: string;
  gym_code: string;
  current_plan_id: string | null;
  current_plan_name: string | null;
  requested_plan_id: string;
  requested_plan_name: string;
  requested_plan_price_minor: string | number;
  currency: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  note: string | null;
  decided_at: Date | string | null;
  created_at: Date | string;
}

interface LockedUpgradeRow {
  id: string;
  gym_id: string;
  requested_plan_id: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  note: string | null;
}

interface PlanRow {
  id: string;
  name: string;
  price_minor: string | number;
  price_annual_minor: string | number;
  billing_cycle: 'MONTHLY' | 'ANNUAL';
  currency: string;
}

type Envelope<T> = { success: true; message: string; data: T; requestId: string };

/** Manages lifecycle of tenant-initiated SaaS plan upgrade requests with atomic subscription + invoice updates. */
@Injectable()
export class SuperadminBillingPlanUpgradesService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
  ) {}

  /** Returns filtered upgrade requests joined with gym and plan names/prices (minor units). */
  async listUpgradeRequests(
    query: SuperadminUpgradeRequestsQueryDto,
  ): Promise<UpgradeRequestWireItem[]> {
    const ds = await this.masterDb.getDataSource();
    const status = query.status ?? 'PENDING';
    const params: unknown[] = [];
    const statusClause = status === 'ALL' ? '' : 'AND ur."status" = $1::plat_saas_upg_status_enum';
    if (status !== 'ALL') params.push(status);

    const raw: unknown = await ds.query(
      `SELECT
         ur."id", ur."gym_id", g."gym_name", g."code" AS "gym_code",
         ur."current_plan_id", cp."name" AS "current_plan_name",
         ur."requested_plan_id", rp."name" AS "requested_plan_name",
         CASE WHEN rp."billing_cycle" = 'ANNUAL' AND rp."price_annual_minor" > 0
              THEN rp."price_annual_minor" ELSE rp."price_minor" END AS "requested_plan_price_minor",
         rp."currency", ur."status", ur."note", ur."decided_at", ur."created_at"
       FROM "platform_saas_plan_upgrade_requests" ur
       INNER JOIN "platform_gyms" g ON g."id" = ur."gym_id" AND g."deleted_at" IS NULL
       LEFT JOIN "platform_saas_plans" cp ON cp."id" = ur."current_plan_id"
       INNER JOIN "platform_saas_plans" rp ON rp."id" = ur."requested_plan_id"
       WHERE ur."deleted_at" IS NULL ${statusClause}
       ORDER BY CASE WHEN ur."status" = 'PENDING' THEN 0 ELSE 1 END, ur."created_at" DESC
       LIMIT 100`,
      params,
    );

    return extractReturningRows<RawUpgradeRow>(raw).map((row) => ({
      id: row.id,
      gymId: row.gym_id,
      gymName: row.gym_name,
      gymCode: row.gym_code,
      currentPlanId: row.current_plan_id,
      currentPlanName: row.current_plan_name,
      requestedPlanId: row.requested_plan_id,
      requestedPlanName: row.requested_plan_name,
      requestedPlanPriceMinor: Number(row.requested_plan_price_minor ?? 0),
      currency: row.currency || 'INR',
      status: row.status,
      note: row.note,
      decidedAt: row.decided_at ? new Date(row.decided_at).toISOString() : null,
      createdAt: new Date(row.created_at).toISOString(),
    }));
  }

  /** Atomically approves a pending upgrade request, updates subscription + gym, and issues a SaaS invoice. */
  async approveUpgradeRequest(
    actorId: string,
    actorRole: string,
    requestIdParam: string,
    dto: SuperadminUpgradeApproveDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<Envelope<UpgradeRequestDecisionResult>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildMeta(actorId, actorRole);
    const cleanNote = dto.note ? sanitizePlainText(dto.note) : null;

    return this.idempotency.executeOnce<Envelope<UpgradeRequestDecisionResult>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_PLANS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_PLANS_LIMITS.APPROVE_UPGRADE_ENDPOINT,
        idempotencyKey,
        payload: { requestId: requestIdParam, note: cleanNote },
      },
      async () => {
        const result = await this.unitOfWork.execute(ds, (session) =>
          this.executeApprove(session.manager, requestIdParam, cleanNote, meta),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Upgrade request approved and subscription updated.',
            data: result,
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  /** Atomically rejects a pending upgrade request with a mandatory reason note. */
  async rejectUpgradeRequest(
    actorId: string,
    actorRole: string,
    requestIdParam: string,
    dto: SuperadminUpgradeRejectDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<Envelope<UpgradeRequestDecisionResult>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildMeta(actorId, actorRole);
    const cleanNote = sanitizePlainText(dto.note);

    return this.idempotency.executeOnce<Envelope<UpgradeRequestDecisionResult>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_PLANS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_PLANS_LIMITS.REJECT_UPGRADE_ENDPOINT,
        idempotencyKey,
        payload: { requestId: requestIdParam, note: cleanNote },
      },
      async () => {
        const result = await this.unitOfWork.execute(ds, async (session) => {
          const reqRow = await this.lockPendingRequest(session.manager, requestIdParam);
          const now = new Date();
          await session.manager.query(
            `UPDATE "platform_saas_plan_upgrade_requests"
             SET "status" = 'REJECTED'::plat_saas_upg_status_enum,
                 "note" = $2,
                 "decided_at" = $3,
                 "updated_at" = $3
             WHERE "id" = $1::uuid`,
            [reqRow.id, cleanNote, now],
          );
          await this.recordAuditAndOutbox(session.manager, {
            eventName: SUPERADMIN_PLANS_EVENTS.UPGRADE_REJECTED,
            gymId: reqRow.gym_id,
            entityId: reqRow.id,
            meta,
            payload: { requestId: reqRow.id, gymId: reqRow.gym_id, status: 'REJECTED', note: cleanNote },
          });
          return {
            id: reqRow.id,
            gymId: reqRow.gym_id,
            status: 'REJECTED' as const,
            subscriptionId: null,
            invoiceId: null,
            invoiceNumber: null,
            decidedAt: now.toISOString(),
            note: cleanNote,
          };
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Upgrade request rejected.',
            data: result,
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  private async executeApprove(
    manager: EntityManager,
    requestIdParam: string,
    cleanNote: string | null,
    meta: { actorId: string; actorRole: string; correlationId: string; ipAddress: string | null },
  ): Promise<UpgradeRequestDecisionResult> {
    const reqRow = await this.lockPendingRequest(manager, requestIdParam);
    const planRaw: unknown = await manager.query(
      `SELECT "id", "name", "price_minor", "price_annual_minor", "billing_cycle", "currency"
       FROM "platform_saas_plans"
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL AND "is_active" = true
       LIMIT 1`,
      [reqRow.requested_plan_id],
    );
    const plan = extractReturningRows<PlanRow>(planRaw)[0];
    if (!plan) throw new SuperadminPlanNotFoundException();

    const now = new Date();
    const isAnnual = plan.billing_cycle === 'ANNUAL';
    const amountMinor = Number(
      isAnnual && Number(plan.price_annual_minor) > 0 ? plan.price_annual_minor : plan.price_minor,
    );
    if (!Number.isSafeInteger(amountMinor) || amountMinor < 0 || amountMinor > 2_147_483_647) {
      throw new SuperadminPlanConflictException(
        'Selected plan price exceeds supported billing limit.',
        SUPERADMIN_PLANS_ERROR_CODES.UPGRADE_ALREADY_DECIDED,
      );
    }

    await manager.query(
      `UPDATE "platform_saas_plan_upgrade_requests"
       SET "status" = 'APPROVED'::plat_saas_upg_status_enum,
           "note" = COALESCE($2, "note"),
           "decided_at" = $3,
           "updated_at" = $3
       WHERE "id" = $1::uuid`,
      [reqRow.id, cleanNote, now],
    );

    const existingSubRaw: unknown = await manager.query(
      `SELECT "id", "expires_at" FROM "platform_saas_subscriptions"
       WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL AND "status" IN ('TRIAL', 'ACTIVE', 'PAST_DUE')
       ORDER BY "created_at" DESC LIMIT 1 FOR UPDATE`,
      [reqRow.gym_id],
    );
    const existingSub = extractReturningRows<{ id: string; expires_at: Date | string | null }>(existingSubRaw)[0];
    // Preserve remaining active paid days instead of discarding them on upgrade.
    const existingExpiryMs = existingSub?.expires_at ? new Date(existingSub.expires_at).getTime() : 0;
    const baseMs = Number.isFinite(existingExpiryMs) && existingExpiryMs > now.getTime() ? existingExpiryMs : now.getTime();
    const expiresAt = new Date(baseMs + (isAnnual ? 365 : 30) * 86_400_000);
    let subscriptionId = existingSub?.id ?? null;
    if (subscriptionId) {
      await manager.query(
        `UPDATE "platform_saas_subscriptions"
         SET "plan_id" = $2::uuid, "status" = 'ACTIVE'::plat_saas_sub_status_enum,
             "amount_minor" = $3::integer, "currency" = $4,
             "starts_at" = $5, "expires_at" = $6, "updated_at" = $5
         WHERE "id" = $1::uuid`,
        [subscriptionId, plan.id, amountMinor, plan.currency || 'INR', now, expiresAt],
      );
    } else {
      subscriptionId = generateUuidV4();
      await manager.query(
        `INSERT INTO "platform_saas_subscriptions"
           ("id", "gym_id", "plan_id", "status", "auto_renew", "starts_at", "expires_at", "amount_minor", "currency")
         VALUES ($1::uuid, $2::uuid, $3::uuid, 'ACTIVE'::plat_saas_sub_status_enum, true, $4, $5, $6::integer, $7)`,
        [subscriptionId, reqRow.gym_id, plan.id, now, expiresAt, amountMinor, plan.currency || 'INR'],
      );
    }

    await manager.query(
      `UPDATE "platform_gyms"
       SET "plan_label" = $2,
           "billing_cycle" = $3::platform_gyms_billing_cycle_enum,
           "subscription_state" = 'ACTIVE'::platform_gyms_subscription_state_enum,
           "trial_ends_at" = NULL,
           "updated_at" = $4
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL`,
      [reqRow.gym_id, plan.name.slice(0, 60), plan.billing_cycle, now],
    );

    const invoiceId = generateUuidV4();
    const invoiceNumber = `SAAS-UPG-${generateUuidV4().slice(0, 8).toUpperCase()}`;
    const dueAt = new Date(now.getTime() + 7 * 86_400_000);
    await manager.query(
      `INSERT INTO "platform_saas_invoices"
         ("id", "gym_id", "subscription_id", "invoice_number", "subtotal_minor", "discount_minor", "tax_minor", "total_minor",
          "currency", "status", "invoice_type", "plan_name", "notes", "issued_at", "due_at")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::bigint, 0, 0, $5::bigint,
               $6, 'ISSUED'::plat_saas_inv_status_enum, 'ONE_TIME'::plat_saas_inv_type_enum, $7, $8, $9, $10)`,
      [invoiceId, reqRow.gym_id, subscriptionId, invoiceNumber, amountMinor, plan.currency || 'INR', plan.name, cleanNote ?? 'Plan upgrade approved', now, dueAt],
    );

    await this.recordAuditAndOutbox(manager, {
      eventName: SUPERADMIN_PLANS_EVENTS.UPGRADE_APPROVED,
      gymId: reqRow.gym_id,
      entityId: reqRow.id,
      meta,
      payload: { requestId: reqRow.id, gymId: reqRow.gym_id, planId: plan.id, subscriptionId, invoiceId, invoiceNumber, amountMinor },
    });

    return {
      id: reqRow.id,
      gymId: reqRow.gym_id,
      status: 'APPROVED',
      subscriptionId,
      invoiceId,
      invoiceNumber,
      decidedAt: now.toISOString(),
      note: cleanNote ?? reqRow.note,
    };
  }

  private async lockPendingRequest(manager: EntityManager, id: string): Promise<LockedUpgradeRow> {
    const raw: unknown = await manager.query(
      `SELECT ur."id", ur."gym_id", ur."requested_plan_id", ur."status", ur."note"
       FROM "platform_saas_plan_upgrade_requests" ur
       INNER JOIN "platform_gyms" g ON g."id" = ur."gym_id" AND g."deleted_at" IS NULL
       WHERE ur."id" = $1::uuid AND ur."deleted_at" IS NULL
       LIMIT 1 FOR UPDATE OF ur`,
      [id],
    );
    const row = extractReturningRows<LockedUpgradeRow>(raw)[0];
    if (!row) {
      throw new NotFoundException({
        message: 'Upgrade request not found for an active gym.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: SUPERADMIN_PLANS_ERROR_CODES.UPGRADE_NOT_FOUND,
        statusCode: HttpStatus.NOT_FOUND,
      });
    }
    if (row.status !== 'PENDING') {
      throw new SuperadminPlanConflictException(
        `Upgrade request is already ${row.status}.`,
        SUPERADMIN_PLANS_ERROR_CODES.UPGRADE_ALREADY_DECIDED,
      );
    }
    return row;
  }

  private async recordAuditAndOutbox(
    manager: EntityManager,
    input: {
      eventName: string;
      gymId: string;
      entityId: string;
      meta: { actorId: string; actorRole: string; correlationId: string; ipAddress: string | null };
      payload: Record<string, unknown>;
    },
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.entityId,
      correlationId: input.meta.correlationId,
      occurredAt: new Date(),
      payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);

    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: null,
      actorId: input.meta.actorId,
      actorRole: input.meta.actorRole,
      action: input.eventName,
      entityType: 'platform_saas_plan_upgrade_requests',
      entityId: input.entityId,
      oldValue: { status: 'PENDING' } as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.meta.correlationId,
      ipAddress: input.meta.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }

  private buildMeta(actorId: string, actorRole: string): {
    actorId: string;
    actorRole: string;
    correlationId: string;
    ipAddress: string | null;
  } {
    const ctx = getCurrentRequestContext();
    return {
      actorId,
      actorRole,
      correlationId: ctx?.requestId ?? generateUuidV4(),
      ipAddress: ctx?.client.ipAddress ?? null,
    };
  }
}
