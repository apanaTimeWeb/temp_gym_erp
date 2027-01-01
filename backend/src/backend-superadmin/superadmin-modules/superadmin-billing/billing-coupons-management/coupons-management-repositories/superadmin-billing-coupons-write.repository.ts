// RESPONSIBILITY: Transactional create and locked update operations on MASTER_DB.platform_saas_coupons (Rules 7, 30, 70, 100).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> platform_saas_coupons + outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { SUPERADMIN_COUPONS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-constants/superadmin-billing-coupons-management.constants';
import {
  SuperadminCouponConflictException,
  SuperadminCouponInvalidPayloadException,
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

interface CreateCouponInput extends AuditMeta {
  code: string;
  dbDiscountType: 'FLAT' | 'PERCENT';
  discountValueMinor: number;
  discountPercent: number;
  currency: string;
  validUntil: Date;
  maxUses: number;
}

interface UpdateCouponInput extends AuditMeta {
  id: string;
  code?: string;
  dbDiscountType?: 'FLAT' | 'PERCENT';
  discountValueMinor?: number;
  discountPercent?: number;
  currency?: string;
  validUntil?: Date;
  maxUses?: number;
}

/** Write repository owning coupon creation and locked field updates inside transactions. */
@Injectable()
export class SuperadminBillingCouponsWriteRepository {
  /** Inserts a new active coupon and emits CREATED outbox/audit atomically. */
  async create(manager: EntityManager, input: CreateCouponInput): Promise<RawPlatformCouponRow> {
    const now = new Date();
    const row = await execCouponUnique(
      manager,
      `INSERT INTO "platform_saas_coupons" (
         "code", "discount_type", "discount_value_minor", "discount_percent",
         "currency", "valid_from", "valid_until", "max_uses", "used_count",
         "status", "created_at", "updated_at"
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0, 'ACTIVE', $6, $6)
       RETURNING ${COUPON_RETURNING_COLUMNS}`,
      [
        input.code,
        input.dbDiscountType,
        input.discountValueMinor,
        input.discountPercent,
        input.currency,
        now,
        input.validUntil,
        input.maxUses,
      ],
    );
    await recordCouponEventAndAudit(manager, {
      eventName: SUPERADMIN_COUPONS_EVENTS.CREATED,
      couponId: row.id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: {
        couponId: row.id,
        code: row.code,
        discountType: row.discount_type,
        currency: row.currency,
        maxUses: input.maxUses,
      },
    });
    return row;
  }

  /** Locks active coupon row, enforces maxUses >= usedCount & discount invariants, and updates atomically. */
  async update(manager: EntityManager, input: UpdateCouponInput): Promise<RawPlatformCouponRow> {
    const lockRaw: unknown = await manager.query(
      `SELECT ${COUPON_RETURNING_COLUMNS} FROM "platform_saas_coupons" WHERE "id" = $1 AND "deleted_at" IS NULL FOR UPDATE`,
      [input.id],
    );
    const existing = extractReturningRows<RawPlatformCouponRow>(lockRaw)[0];
    if (!existing) throw new SuperadminCouponNotFoundException();

    const currentUsed = Math.trunc(Number(existing.used_count));
    if (currentUsed > 0) {
      const codeChanged = input.code !== undefined && input.code !== existing.code;
      const typeChanged = input.dbDiscountType !== undefined && input.dbDiscountType !== existing.discount_type;
      const curChanged = input.currency !== undefined && input.currency !== existing.currency;
      const minorChanged =
        input.discountValueMinor !== undefined &&
        Math.trunc(Number(input.discountValueMinor)) !== Math.trunc(Number(existing.discount_value_minor));
      const pctChanged =
        input.discountPercent !== undefined &&
        Math.trunc(Number(input.discountPercent)) !== Math.trunc(Number(existing.discount_percent));
      if (codeChanged || typeChanged || curChanged || minorChanged || pctChanged) {
        throw new SuperadminCouponConflictException(
          'Code, discount type, discount value, and currency cannot be modified after a coupon has been redeemed.',
        );
      }
    }
    if (input.maxUses !== undefined && input.maxUses < currentUsed) {
      throw new SuperadminCouponConflictException(
        'maxUses cannot be lower than current redemptions.',
      );
    }

    const nextType = input.dbDiscountType ?? existing.discount_type;
    const nextPct =
      input.discountPercent ??
      (nextType === 'PERCENT' ? Math.trunc(Number(existing.discount_percent)) : 0);
    const nextMinor =
      input.discountValueMinor ??
      (nextType === 'FLAT' ? Math.trunc(Number(existing.discount_value_minor)) : 0);
    if (nextType === 'PERCENT' && (nextPct < 1 || nextPct > 100)) {
      throw new SuperadminCouponInvalidPayloadException(
        'Percentage discount must be between 1 and 100.',
      );
    }
    if (nextType === 'FLAT' && nextMinor < 1) {
      throw new SuperadminCouponInvalidPayloadException(
        'Exact discount minor units must be positive.',
      );
    }

    const nextValidUntil = input.validUntil ?? existing.valid_until;
    const validFromDate =
      existing.valid_from instanceof Date ? existing.valid_from : new Date(existing.valid_from);
    if (new Date(nextValidUntil).getTime() < validFromDate.getTime()) {
      throw new SuperadminCouponInvalidPayloadException(
        'expiryDate cannot be earlier than the coupon valid-from date.',
      );
    }

    const now = new Date();
    const row = await execCouponUnique(
      manager,
      `UPDATE "platform_saas_coupons"
       SET "code" = $2, "discount_type" = $3, "discount_value_minor" = $4,
           "discount_percent" = $5, "currency" = $6, "valid_until" = $7,
           "max_uses" = $8, "updated_at" = $9
       WHERE "id" = $1 AND "deleted_at" IS NULL
       RETURNING ${COUPON_RETURNING_COLUMNS}`,
      [
        input.id,
        input.code ?? existing.code,
        nextType,
        nextType === 'FLAT' ? nextMinor : 0,
        nextType === 'PERCENT' ? nextPct : 0,
        input.currency ?? existing.currency,
        nextValidUntil,
        input.maxUses ?? existing.max_uses,
        now,
      ],
    );
    await recordCouponEventAndAudit(manager, {
      eventName: SUPERADMIN_COUPONS_EVENTS.UPDATED,
      couponId: row.id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: { couponId: row.id, code: row.code, discountType: row.discount_type },
    });
    return row;
  }
}
