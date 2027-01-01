// RESPONSIBILITY: Executes transactional create, update, status toggle, and soft delete on platform_affiliates (Rules 7, 30, 39A, 70, 100).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> MASTER_DB.platform_affiliates + outbox/audit.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { SUPERADMIN_AFFILIATES_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';
import {
  SuperadminAffiliateDuplicateException,
  SuperadminAffiliateNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-exceptions/superadmin-affiliates-management.exceptions';
import {
  AFFILIATE_RETURNING_COLUMNS,
  isPgUniqueViolation,
  recordAffiliateEventAndAudit,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/superadmin-affiliates-management-audit.utils';

import type { AffiliateWireStatus } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';
import type { RawPlatformAffiliateRow } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-types/superadmin-affiliates-management.types';
import type { EntityManager } from 'typeorm';

interface AuditMeta {
  actorId: string;
  correlationId: string;
  ipAddress: string | null;
}

interface CreateInput extends AuditMeta {
  code: string;
  name: string;
  email: string;
  currency: string;
  commissionBps: number;
  payoutDetailsEncrypted: string | null;
}

interface UpdateInput extends AuditMeta {
  id: string;
  code?: string;
  name?: string;
  email?: string;
  currency?: string;
  commissionBps?: number;
  payoutDetailsEncrypted?: string | null;
}

/** Write repository owning affiliate lifecycle mutations inside caller-managed transactions. */
@Injectable()
export class SuperadminAffiliatesManagementWriteRepository {
  /** Inserts a new active affiliate row and records outbox/audit metadata atomically. */
  async createAffiliate(
    manager: EntityManager,
    input: CreateInput,
  ): Promise<RawPlatformAffiliateRow> {
    const now = new Date();
    const row = await this.execUnique(
      manager,
      `INSERT INTO "platform_affiliates" (
         "code", "name", "email", "currency", "commission_bps",
         "payout_details_encrypted", "status", "created_at", "updated_at"
       )
       VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', $7, $7)
       RETURNING ${AFFILIATE_RETURNING_COLUMNS}`,
      [
        input.code,
        input.name,
        input.email,
        input.currency,
        input.commissionBps,
        input.payoutDetailsEncrypted,
        now,
      ],
    );
    await recordAffiliateEventAndAudit(manager, {
      eventName: SUPERADMIN_AFFILIATES_EVENTS.CREATED,
      affiliateId: row.id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: {
        affiliateId: row.id,
        referralCode: row.code,
        currency: row.currency,
        commissionBps: row.commission_bps,
        hasPayoutDetails: Boolean(input.payoutDetailsEncrypted),
      },
    });
    return row;
  }

  /** Partially updates an active affiliate while preserving payout ciphertext when undefined. */
  async updateAffiliate(
    manager: EntityManager,
    input: UpdateInput,
  ): Promise<RawPlatformAffiliateRow> {
    const now = new Date();
    const sets: string[] = ['"updated_at" = $2'];
    const params: unknown[] = [input.id, now];
    const entries: Array<[string, unknown]> = [
      ['"code"', input.code],
      ['"name"', input.name],
      ['"email"', input.email],
      ['"currency"', input.currency],
      ['"commission_bps"', input.commissionBps],
      ['"payout_details_encrypted"', input.payoutDetailsEncrypted],
    ];
    for (const [col, val] of entries) {
      if (val !== undefined) {
        params.push(val);
        sets.push(`${col} = $${params.length}`);
      }
    }
    const row = await this.execUnique(
      manager,
      `UPDATE "platform_affiliates" SET ${sets.join(', ')} WHERE "id" = $1 AND "deleted_at" IS NULL RETURNING ${AFFILIATE_RETURNING_COLUMNS}`,
      params,
    );
    await recordAffiliateEventAndAudit(manager, {
      eventName: SUPERADMIN_AFFILIATES_EVENTS.UPDATED,
      affiliateId: row.id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: {
        affiliateId: row.id,
        referralCode: row.code,
        commissionBps: row.commission_bps,
        payoutDetailsUpdated: input.payoutDetailsEncrypted !== undefined,
      },
    });
    return row;
  }

  /** Transitions affiliate status between ACTIVE and INACTIVE atomically. */
  async updateStatus(
    manager: EntityManager,
    input: AuditMeta & { id: string; status: AffiliateWireStatus },
  ): Promise<RawPlatformAffiliateRow> {
    const lockRaw: unknown = await manager.query(
      `SELECT ${AFFILIATE_RETURNING_COLUMNS} FROM "platform_affiliates" WHERE "id" = $1 AND "deleted_at" IS NULL FOR UPDATE`,
      [input.id],
    );
    const existing = extractReturningRows<RawPlatformAffiliateRow>(lockRaw)[0];
    if (!existing) throw new SuperadminAffiliateNotFoundException();
    if (existing.status === input.status) {
      return existing;
    }

    const now = new Date();
    const raw: unknown = await manager.query(
      `UPDATE "platform_affiliates" SET "status" = $2::plat_aff_status_enum, "updated_at" = $3 WHERE "id" = $1 AND "deleted_at" IS NULL RETURNING ${AFFILIATE_RETURNING_COLUMNS}`,
      [input.id, input.status, now],
    );
    const row = extractReturningRows<RawPlatformAffiliateRow>(raw)[0];
    if (!row) throw new SuperadminAffiliateNotFoundException();
    await recordAffiliateEventAndAudit(manager, {
      eventName: SUPERADMIN_AFFILIATES_EVENTS.STATUS_CHANGED,
      affiliateId: row.id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: { affiliateId: row.id, status: input.status },
    });
    return row;
  }

  /** Soft-deletes an active affiliate partner while preserving immutable history. */
  async softDelete(manager: EntityManager, input: AuditMeta & { id: string }): Promise<void> {
    const now = new Date();
    const raw: unknown = await manager.query(
      `UPDATE "platform_affiliates" SET "deleted_at" = $2, "updated_at" = $2 WHERE "id" = $1 AND "deleted_at" IS NULL RETURNING "id"`,
      [input.id, now],
    );
    const deleted = extractReturningRows<{ id: string }>(raw)[0];
    if (!deleted) throw new SuperadminAffiliateNotFoundException();
    await recordAffiliateEventAndAudit(manager, {
      eventName: SUPERADMIN_AFFILIATES_EVENTS.DELETED,
      affiliateId: deleted.id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: { affiliateId: deleted.id, deleted: true },
    });
  }

  private async execUnique(
    manager: EntityManager,
    sql: string,
    params: unknown[],
  ): Promise<RawPlatformAffiliateRow> {
    let raw: unknown;
    try {
      raw = await manager.query(sql, params);
    } catch (error) {
      if (isPgUniqueViolation(error)) throw new SuperadminAffiliateDuplicateException();
      throw error;
    }
    const row = extractReturningRows<RawPlatformAffiliateRow>(raw)[0];
    if (!row) throw new SuperadminAffiliateNotFoundException();
    return row;
  }
}
