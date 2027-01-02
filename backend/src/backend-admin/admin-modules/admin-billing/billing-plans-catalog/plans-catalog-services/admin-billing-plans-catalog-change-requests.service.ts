// RESPONSIBILITY: Lists and atomically approves/rejects gym membership_change_requests for Admin (Rules 8, 39A, 41, 103, 109).
// FLOW: AdminBillingPlansCatalog controllers -> ChangeRequestsService -> TENANT_DB TX(FOR UPDATE + apply + outbox + audit).

import { BadRequestException, ConflictException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface AdminChangeRequestWire {
  readonly id: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly subscriptionId: string | null;
  readonly requestedPlanId: string | null;
  readonly planName: string | null;
  readonly requestType: string;
  readonly reason: string | null;
  readonly status: string;
  readonly decidedAt: string | null;
  readonly createdAt: string;
}

/** Handles gym-wide membership change request review and atomic subscription updates for ADMIN. */
@Injectable()
export class AdminBillingPlansCatalogChangeRequestsService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
  ) {}

  /** Lists membership change requests across all branches inside the caller gym. */
  async listChangeRequests(status?: string): Promise<AdminChangeRequestWire[]> {
    const gymId = this.tenantContext.getGymId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const clean = status?.trim().toUpperCase();
    const allowed = new Set(['PENDING', 'APPROVED', 'REJECTED']);
    const statusParam = clean && allowed.has(clean) ? clean : null;
    const rows = (await ds.query(
      `SELECT r."id", r."branch_id", b."name" AS "branch_name", r."subscription_id",
              r."requested_plan_id", p."name" AS "plan_name",
              r."request_type", r."reason", r."status"::text AS "status",
              r."decided_at", r."created_at"
       FROM "membership_change_requests" r
       LEFT JOIN "branches" b ON b."id" = r."branch_id" AND b."gym_id" = r."gym_id"
       LEFT JOIN "membership_plans" p ON p."id" = r."requested_plan_id" AND p."gym_id" = r."gym_id"
       WHERE r."gym_id" = $1::uuid
         AND r."deleted_at" IS NULL
         AND ($2::text IS NULL OR r."status"::text = $2)
       ORDER BY r."created_at" DESC`,
      [gymId, statusParam],
    )) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      branchId: String(r.branch_id),
      branchName: r.branch_name ? String(r.branch_name) : null,
      subscriptionId: r.subscription_id ? String(r.subscription_id) : null,
      requestedPlanId: r.requested_plan_id ? String(r.requested_plan_id) : null,
      planName: r.plan_name ? String(r.plan_name) : null,
      requestType: String(r.request_type ?? 'PLAN_CHANGE'),
      reason: r.reason ? String(r.reason) : null,
      status: String(r.status),
      decidedAt: r.decided_at instanceof Date ? r.decided_at.toISOString() : (r.decided_at ? String(r.decided_at) : null),
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at ?? ''),
    }));
  }

  /** Approves or rejects a PENDING change request and atomically applies subscription updates when APPROVED. */
  async decideChangeRequest(
    actor: AuthenticatedActor,
    id: string,
    rawStatus: string | undefined,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<{ success: true; message: string; data: { requestId: string; status: string; applied: boolean }; requestId: string }>> {
    if (!UUID_RE.test(id)) {
      throw new BadRequestException({ message: 'Invalid change request ID.', error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: 'MEMBERSHIP.CHANGE_REQUEST.INVALID_ID', statusCode: HttpStatus.BAD_REQUEST });
    }
    const nextStatus = (rawStatus ?? '').trim().toUpperCase();
    if (nextStatus !== 'APPROVED' && nextStatus !== 'REJECTED') {
      throw new BadRequestException({ message: 'Status must be APPROVED or REJECTED.', error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: 'MEMBERSHIP.CHANGE_REQUEST.INVALID_STATUS', statusCode: HttpStatus.BAD_REQUEST });
    }
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `GYM:${gymId}`, endpoint: `PATCH /api/v1/admin/plans/change-requests/${id}`, idempotencyKey, payload: { id, status: nextStatus } },
      async () => {
        const data = await this.unitOfWork.execute(ds, async (session) => {
          const locked = extractReturningRows<{
            id: string; branch_id: string; status: string; subscription_id: string | null;
            requested_plan_id: string | null; request_type: string;
          }>(await session.manager.query(
            `SELECT "id", "branch_id", "status"::text AS "status", "subscription_id", "requested_plan_id", "request_type"
             FROM "membership_change_requests"
             WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
             FOR UPDATE`,
            [id, gymId],
          ));
          const row = locked[0];
          if (!row) {
            throw new NotFoundException({ message: 'Change request not found.', error: ERROR_CATEGORIES.NOT_FOUND, errorCode: 'MEMBERSHIP.CHANGE_REQUEST.NOT_FOUND', statusCode: HttpStatus.NOT_FOUND });
          }
          if (row.status !== 'PENDING') {
            throw new ConflictException({ message: `Change request is already ${row.status}.`, error: ERROR_CATEGORIES.CONFLICT, errorCode: 'MEMBERSHIP.CHANGE_REQUEST.ALREADY_DECIDED', statusCode: HttpStatus.CONFLICT });
          }
          const applied = nextStatus === 'APPROVED' && row.subscription_id
            ? await this.applyChange(session.manager, gymId, row.branch_id, actor.userId, row)
            : false;
          if (nextStatus === 'APPROVED' && !applied) {
            throw new ConflictException({
              message: 'Change request could not be applied to the current subscription state.',
              error: ERROR_CATEGORIES.CONFLICT,
              errorCode: 'MEMBERSHIP.CHANGE_REQUEST.NOT_APPLICABLE',
              statusCode: HttpStatus.CONFLICT,
            });
          }

          await session.manager.query(
            `UPDATE "membership_change_requests"
             SET "status" = $3::"mem_chg_req_status_enum", "decided_at" = now(), "updated_at" = now()
             WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`,
            [id, gymId, nextStatus],
          );
          await session.manager.getRepository(EventsOutboxEntity).insert({
            eventId: generateUuidV4(), eventName: 'MEMBERSHIP.CHANGE_REQUEST.DECIDED', eventVersion: 1,
            gymId, branchId: row.branch_id, aggregateId: id, correlationId: requestId, occurredAt: new Date(),
            payload: { changeRequestId: id, subscriptionId: row.subscription_id, planId: row.requested_plan_id, status: nextStatus, applied } as QueryDeepPartialEntity<Record<string, unknown>>,
            status: OutboxEventStatus.PENDING, attempts: 0, publishedAt: null, lastError: null,
          });
          await session.manager.getRepository(AuditLogEntity).insert({
            gymId, branchId: row.branch_id, actorId: actor.userId, actorRole: actor.role,
            action: 'MEMBERSHIP.CHANGE_REQUEST.DECIDED', entityType: 'membership_change_request', entityId: id,
            oldValue: { status: 'PENDING' } as QueryDeepPartialEntity<Record<string, unknown>>,
            newValue: { status: nextStatus, applied } as QueryDeepPartialEntity<Record<string, unknown>>,
            correlationId: requestId, ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
          });
          return { requestId: id, status: nextStatus, applied };
        });
        return { statusCode: HttpStatus.OK, body: { success: true, message: `Change request ${nextStatus.toLowerCase()}.`, data, requestId } };
      },
    );
  }

  private async applyChange(
    manager: EntityManager, gymId: string, branchId: string, actorId: string,
    req: { subscription_id: string | null; requested_plan_id: string | null; request_type: string },
  ): Promise<boolean> {
    if (!req.subscription_id) return false;
    const sub = extractReturningRows<{ id: string; member_id: string; start_date: string; paid_minor: number; status: string }>(
      await manager.query(
        `SELECT "id", "member_id", "start_date"::text AS "start_date", "paid_minor", "status"::text AS "status"
         FROM "member_subscriptions"
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
         FOR UPDATE`,
        [req.subscription_id, gymId, branchId],
      ),
    )[0];
    if (!sub) return false;
    const kind = String(req.request_type || 'PLAN_CHANGE').toUpperCase();
    if (kind === 'PLAN_CHANGE' && req.requested_plan_id) {
      const plan = extractReturningRows<{
        id: string;
        price_1_month_minor: number;
        price_3_month_minor: number;
        price_6_month_minor: number;
        price_12_month_minor: number;
        price_minor: number;
        duration_days: number;
      }>(
        await manager.query(
          `SELECT "id", "price_1_month_minor", "price_3_month_minor", "price_6_month_minor", "price_12_month_minor", "price_minor", "duration_days"
           FROM "membership_plans"
           WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
          [req.requested_plan_id, gymId],
        ),
      )[0];
      if (!plan) throw new NotFoundException({ message: 'Requested plan not found.', error: ERROR_CATEGORIES.NOT_FOUND, errorCode: 'MEMBERSHIP.PLAN.NOT_FOUND', statusCode: HttpStatus.NOT_FOUND });
      const days = Math.max(1, Math.trunc(Number(plan.duration_days || 30)));
      const tieredPrice =
        days >= 330 && plan.price_12_month_minor > 0 ? plan.price_12_month_minor
          : days >= 165 && plan.price_6_month_minor > 0 ? plan.price_6_month_minor
            : days >= 75 && plan.price_3_month_minor > 0 ? plan.price_3_month_minor
              : plan.price_1_month_minor > 0 ? plan.price_1_month_minor
                : plan.price_minor;
      const total = Math.max(0, Math.trunc(Number(tieredPrice)));
      const due = Math.max(0, total - Math.max(0, Math.trunc(Number(sub.paid_minor ?? 0))));
      const base = new Date(`${sub.start_date}T00:00:00.000Z`);
      base.setUTCDate(base.getUTCDate() + days);
      const endDate = base.toISOString().slice(0, 10);
      await manager.query(
        `UPDATE "member_subscriptions" SET "plan_id" = $3::uuid, "total_minor" = $4::int, "due_minor" = $5::int, "end_date" = $6::date, "actor_id" = $7::uuid, "updated_at" = now()
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`,
        [sub.id, gymId, plan.id, total, due, endDate, actorId],
      );
      return true;
    }
    if (kind === 'FREEZE' && sub.status === 'ACTIVE') {
      const from = new Date().toISOString().slice(0, 10);
      const untilDt = new Date(); untilDt.setUTCDate(untilDt.getUTCDate() + 30);
      const until = untilDt.toISOString().slice(0, 10);
      await manager.query(
        `UPDATE "member_subscriptions" SET "status" = 'FROZEN'::"member_subs_status_enum", "freeze_from" = $3::date, "freeze_until" = $4::date, "actor_id" = $5::uuid, "updated_at" = now()
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`,
        [sub.id, gymId, from, until, actorId],
      );
      const otherActive = extractReturningRows<{ id: string }>(
        await manager.query(
          `SELECT "id" FROM "member_subscriptions"
           WHERE "gym_id" = $1::uuid AND "member_id" = $2::uuid AND "id" <> $3::uuid
             AND "status"::text = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
          [gymId, sub.member_id, sub.id],
        ),
      );
      if (otherActive.length === 0) {
        await manager.query(`UPDATE "members" SET "status" = 'FROZEN'::"members_status_enum", "updated_at" = now() WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`, [sub.member_id, gymId]);
      }
      return true;
    }
    if (kind === 'CANCEL' && (sub.status === 'ACTIVE' || sub.status === 'FROZEN' || sub.status === 'PENDING')) {
      await manager.query(
        `UPDATE "member_subscriptions" SET "status" = 'CANCELLED'::"member_subs_status_enum", "freeze_from" = NULL, "freeze_until" = NULL, "actor_id" = $3::uuid, "updated_at" = now()
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`,
        [sub.id, gymId, actorId],
      );
      const otherActive = extractReturningRows<{ id: string }>(
        await manager.query(
          `SELECT "id" FROM "member_subscriptions"
           WHERE "gym_id" = $1::uuid AND "member_id" = $2::uuid AND "id" <> $3::uuid
             AND "status"::text = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`,
          [gymId, sub.member_id, sub.id],
        ),
      );
      if (otherActive.length === 0) {
        await manager.query(`UPDATE "members" SET "status" = 'INACTIVE'::"members_status_enum", "updated_at" = now() WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`, [sub.member_id, gymId]);
      }
      return true;
    }
    return false;
  }
}
