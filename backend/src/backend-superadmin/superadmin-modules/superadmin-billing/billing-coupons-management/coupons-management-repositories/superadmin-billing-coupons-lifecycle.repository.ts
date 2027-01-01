// RESPONSIBILITY: Transactional status toggle, soft-delete, and restore mutations on platform_saas_coupons (Rules 7, 30, 70, 100).
// FLOW: Orchestrator -> UnitOfWork -> LifecycleRepository -> platform_saas_coupons + outbox + audit_logs.

import { ConflictException, HttpStatus, Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { SUPERADMIN_COUPONS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-constants/superadmin-billing-coupons-management.constants';
import {
  SuperadminCouponConflictException,
  SuperadminCouponNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-exceptions/superadmin-billing-coupons-management.exceptions';
import {
  COUPON_RETURNING_COLUMNS,
  execCouponUnique,
  recordCouponEventAndAudit,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-repositories/superadmin-billing-coupons-audit.utils';

import type { RawPlatformCouponRow } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-types/superadmin-billing-coupons-management.types';
import type { EntityManager } from 'typeorm';

interface AuditMeta {
  actorId: string;
  correlationId: string;
  ipAddress: string | null;
}

/** Lifecycle repository owning status toggle, soft-delete, and restore transitions. */
@Injectable()
export class SuperadminBillingCouponsLifecycleRepository {
  /** Toggles coupon DB status between ACTIVE and DISABLED, blocking reactivation of expired coupons. */
  async updateStatus(
    manager: EntityManager,
    input: AuditMeta & { id: string; dbStatus: 'ACTIVE' | 'DISABLED' },
  ): Promise<RawPlatformCouponRow> {
    const lockRaw: unknown = await manager.query(
      `SELECT ${COUPON_RETURNING_COLUMNS} FROM "platform_saas_coupons" WHERE "id" = $1 AND "deleted_at" IS NULL FOR UPDATE`,
      [input.id],
    );
    const existing = extractReturningRows<RawPlatformCouponRow>(lockRaw)[0];
    if (!existing) throw new SuperadminCouponNotFoundException();
    if (
      input.dbStatus === 'ACTIVE' &&
      existing.valid_until &&
      new Date(existing.valid_until).getTime() < Date.now()
    ) {
      throw new ConflictException({
        message: 'Expired coupon cannot be reactivated.',
        error: 'CONFLICT',
        errorCode: 'COUPONS.COUPON.EXPIRED',
        statusCode: HttpStatus.CONFLICT,
      });
    }
    if (
      input.dbStatus === 'ACTIVE' &&
      Number(existing.max_uses) > 0 &&
      Number(existing.used_count) >= Number(existing.max_uses)
    ) {
      throw new ConflictException({
        message: 'Depleted coupon cannot be reactivated.',
        error: 'CONFLICT',
        errorCode: 'COUPONS.COUPON.DEPLETED',
        statusCode: HttpStatus.CONFLICT,
      });
    }
    if (existing.status === input.dbStatus) {
      return existing;
    }
    const now = new Date();
    const raw: unknown = await manager.query(
      `UPDATE "platform_saas_coupons" SET "status" = $2, "updated_at" = $3 WHERE "id" = $1 AND "deleted_at" IS NULL RETURNING ${COUPON_RETURNING_COLUMNS}`,
      [input.id, input.dbStatus, now],
    );
    const row = extractReturningRows<RawPlatformCouponRow>(raw)[0];
    if (!row) throw new SuperadminCouponNotFoundException();
    await recordCouponEventAndAudit(manager, {
      eventName: SUPERADMIN_COUPONS_EVENTS.STATUS_CHANGED,
      couponId: row.id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: { couponId: row.id, status: input.dbStatus },
    });
    return row;
  }

  /** Soft-deletes an active coupon preserving immutable redemption history. */
  async softDelete(manager: EntityManager, input: AuditMeta & { id: string }): Promise<void> {
    const now = new Date();
    const raw: unknown = await manager.query(
      `UPDATE "platform_saas_coupons" SET "deleted_at" = $2, "updated_at" = $2 WHERE "id" = $1 AND "deleted_at" IS NULL RETURNING "id"`,
      [input.id, now],
    );
    const deleted = extractReturningRows<{ id: string }>(raw)[0];
    if (!deleted) throw new SuperadminCouponNotFoundException();
    await recordCouponEventAndAudit(manager, {
      eventName: SUPERADMIN_COUPONS_EVENTS.DELETED,
      couponId: deleted.id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: { couponId: deleted.id, deleted: true },
    });
  }

  /** Restores a soft-deleted coupon (409 if active or if code collides with another active coupon). */
  async restore(
    manager: EntityManager,
    input: AuditMeta & { id: string },
  ): Promise<RawPlatformCouponRow> {
    const checkRaw: unknown = await manager.query(
      `SELECT "id", "deleted_at" FROM "platform_saas_coupons" WHERE "id" = $1 LIMIT 1`,
      [input.id],
    );
    const existing = extractReturningRows<{ id: string; deleted_at: Date | null }>(checkRaw)[0];
    if (!existing) throw new SuperadminCouponNotFoundException();
    if (existing.deleted_at === null) {
      throw new SuperadminCouponConflictException('Coupon is already active.');
    }
    const now = new Date();
    const row = await execCouponUnique(
      manager,
      `UPDATE "platform_saas_coupons"
       SET "deleted_at" = NULL, "updated_at" = $2
       WHERE "id" = $1 AND "deleted_at" IS NOT NULL
       RETURNING ${COUPON_RETURNING_COLUMNS}`,
      [input.id, now],
    );
    await recordCouponEventAndAudit(manager, {
      eventName: SUPERADMIN_COUPONS_EVENTS.RESTORED,
      couponId: row.id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: { couponId: row.id, restored: true },
    });
    return row;
  }
}
