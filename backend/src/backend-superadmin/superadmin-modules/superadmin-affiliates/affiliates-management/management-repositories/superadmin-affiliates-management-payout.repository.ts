// RESPONSIBILITY: Atomically disburses pending affiliate commission using SELECT FOR UPDATE row lock (Rules 30, 41, 70, 122).
// FLOW: Orchestrator -> UnitOfWork -> PayoutRepository -> lock platform_affiliates -> zero balance -> INSERT platform_affiliate_payouts (same-DB SQL contract, zero sibling import) + outbox/audit.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  PAYOUT_TABLE_INT4_MAX,
  SUPERADMIN_AFFILIATES_EVENTS,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';
import {
  SuperadminAffiliateNoPendingPayoutException,
  SuperadminAffiliateNotFoundException,
  SuperadminAffiliatePayoutLimitExceededException,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-exceptions/superadmin-affiliates-management.exceptions';
import {
  AFFILIATE_RETURNING_COLUMNS,
  recordAffiliateEventAndAudit,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/superadmin-affiliates-management-audit.utils';

import type { RawPlatformAffiliateRow } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-types/superadmin-affiliates-management.types';
import type { EntityManager } from 'typeorm';

function buildPayoutReference(now: Date): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `PAY-${y}${m}${d}-${generateUuidV4().slice(0, 8).toUpperCase()}`;
}

/** Payout repository serializing concurrent commission payouts strictly inside PostgreSQL transactions. */
@Injectable()
export class SuperadminAffiliatesManagementPayoutRepository {
  /**
   * Locks the affiliate row FOR UPDATE, verifies positive pending minor units within int4 ledger bounds,
   * clears pending_payout_minor, records a PAID ledger row, and writes outbox/audit metadata atomically.
   */
  async payPendingCommission(
    manager: EntityManager,
    input: {
      id: string;
      actorId: string;
      correlationId: string;
      ipAddress: string | null;
    },
  ): Promise<{
    row: RawPlatformAffiliateRow;
    payoutId: string;
    amountMinor: number;
    referenceCode: string;
  }> {
    const rawLocked: unknown = await manager.query(
      `SELECT "id", "currency", "pending_payout_minor"::text AS "pending_payout_minor"
       FROM "platform_affiliates"
       WHERE "id" = $1 AND "deleted_at" IS NULL
       FOR UPDATE`,
      [input.id],
    );
    const locked = Array.isArray(rawLocked)
      ? (rawLocked[0] as { id: string; currency: string; pending_payout_minor: string } | undefined)
      : undefined;

    if (!locked) {
      throw new SuperadminAffiliateNotFoundException();
    }

    const pendingBigInt = BigInt(locked.pending_payout_minor);
    if (pendingBigInt <= 0n) {
      throw new SuperadminAffiliateNoPendingPayoutException();
    }
    if (pendingBigInt > BigInt(PAYOUT_TABLE_INT4_MAX)) {
      throw new SuperadminAffiliatePayoutLimitExceededException();
    }

    const amountMinor = Number(pendingBigInt);
    const now = new Date();
    const referenceCode = buildPayoutReference(now);

    const rawUpdated: unknown = await manager.query(
      `UPDATE "platform_affiliates"
       SET "pending_payout_minor" = 0, "updated_at" = $2
       WHERE "id" = $1 AND "deleted_at" IS NULL
       RETURNING ${AFFILIATE_RETURNING_COLUMNS}`,
      [input.id, now],
    );
    const updatedRow = extractReturningRows<RawPlatformAffiliateRow>(rawUpdated)[0];
    if (!updatedRow) {
      throw new SuperadminAffiliateNotFoundException();
    }

    // Same-DB atomic payout contract (zero sibling TS/entity import; DDL owned by affiliates-payout-history).
    const rawPayout: unknown = await manager.query(
      `INSERT INTO "platform_affiliate_payouts" (
         "affiliate_id", "amount_minor", "currency", "status", "reference_code", "paid_at", "created_at", "updated_at"
       )
       VALUES ($1, $2, $3, 'PAID', $4, $5, $5, $5)
       RETURNING "id"`,
      [input.id, amountMinor, locked.currency, referenceCode, now],
    );
    const payoutId = extractReturningRows<{ id: string }>(rawPayout)[0]?.id ?? '';

    await recordAffiliateEventAndAudit(manager, {
      eventName: SUPERADMIN_AFFILIATES_EVENTS.COMMISSION_PAID,
      affiliateId: updatedRow.id,
      actorId: input.actorId,
      correlationId: input.correlationId,
      ipAddress: input.ipAddress,
      occurredAt: now,
      payload: {
        affiliateId: updatedRow.id,
        payoutId,
        amountMinor,
        currency: locked.currency,
        referenceCode,
      },
    });

    return { row: updatedRow, payoutId, amountMinor, referenceCode };
  }
}
