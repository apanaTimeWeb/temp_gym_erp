// RESPONSIBILITY: Atomic Admin payout settle (PAID) and reject (FAILED) workflows with FOR UPDATE, audit/outbox, durable PG idempotency, and post-commit cache invalidation (Rules 8B, 103, 106).
// FLOW: CommandController -> CommandService -> IdempotencyService -> UnitOfWork -> post-commit Redis version bump.

import { ConflictException, HttpStatus, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';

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
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PAYOUTS_CACHE_CONFIG,
  PAYOUTS_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';
import { PayoutsInvalidIdException } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-exceptions/admin-finance-payouts-management.exceptions';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface LockedPayoutRow {
  id: string;
  branch_id: string;
  status: string;
  amount_minor: number | string;
  currency: string;
  reference_code: string | null;
}

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

const SETTLEABLE_PAYOUT_STATUSES = new Set(['PENDING', 'PROCESSING']);
const REJECTABLE_PAYOUT_STATUSES = new Set(['PENDING']);

/** Executes atomic Admin payout settlement (`PAID`) or rejection (`FAILED`) matching `payouts_status_enum`. */
@Injectable()
export class AdminFinancePayoutsManagementCommandService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpCachesAfterCommit(gymId: string): Promise<void> {
    await this.redisCache.set(
      this.redisCache.buildKey(PAYOUTS_CACHE_CONFIG.NAMESPACE, gymId, 'ver'),
      generateUuidV4(),
      PAYOUTS_CACHE_CONFIG.VERSION_TTL_SECONDS,
    ).catch(() => undefined);
  }

  async settlePayout(
    actor: AuthenticatedActor,
    payoutId: string,
    referenceCode: string | undefined,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<{ id: string; status: string }>>> {
    return this.transitionPayout(actor, payoutId, 'PAID', { referenceCode }, idempotencyKey);
  }

  async rejectPayout(
    actor: AuthenticatedActor,
    payoutId: string,
    reason: string | undefined,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<{ id: string; status: string }>>> {
    return this.transitionPayout(actor, payoutId, 'FAILED', { reason }, idempotencyKey);
  }

  private async transitionPayout(
    actor: AuthenticatedActor,
    payoutId: string,
    nextStatus: 'PAID' | 'FAILED',
    meta: { referenceCode?: string; reason?: string },
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<{ id: string; status: string }>>> {
    if (!PAYOUTS_PATTERNS.UUID.test(payoutId)) throw new PayoutsInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const action = nextStatus === 'PAID' ? 'settle' : 'reject';

    return this.idempotency.executeOnce<ApiBody<{ id: string; status: string }>>(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: `PATCH /api/v1/admin/payouts/${payoutId}/${action}`,
        idempotencyKey,
        payload: { payoutId, nextStatus, referenceCode: meta.referenceCode ?? null, reason: meta.reason ?? null },
      },
      async () => {
        await this.unitOfWork.execute(ds, async (session) => {
          const locked = extractReturningRows<LockedPayoutRow>(
            await session.manager.query(
              `SELECT "id", "branch_id", "status"::text AS "status", "amount_minor", "currency", "reference_code"
               FROM "payouts"
               WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
               LIMIT 1 FOR UPDATE`,
              [payoutId, gymId],
            ),
          )[0];
          if (!locked) {
            throw new NotFoundException({
              message: 'Payout not found for this gym.',
              error: ERROR_CATEGORIES.NOT_FOUND,
              errorCode: 'PAYOUTS.RECORD.NOT_FOUND',
              statusCode: HttpStatus.NOT_FOUND,
            });
          }
          const allowedSet = nextStatus === 'PAID' ? SETTLEABLE_PAYOUT_STATUSES : REJECTABLE_PAYOUT_STATUSES;
          if (!allowedSet.has(locked.status)) {
            throw new ConflictException({
              message: `Payout in status ${locked.status} cannot be updated to ${nextStatus}.`,
              error: ERROR_CATEGORIES.CONFLICT,
              errorCode: 'PAYOUTS.STATUS.INVALID_TRANSITION',
              statusCode: HttpStatus.CONFLICT,
            });
          }

          if (nextStatus === 'PAID') {
            await session.manager.query(
              `UPDATE "payouts"
               SET "status" = 'PAID'::"payouts_status_enum",
                   "approved_by_user_id" = $1::uuid,
                   "approved_at" = now(),
                   "paid_at" = now(),
                   "reference_code" = COALESCE($2, "reference_code"),
                   "updated_at" = now()
               WHERE "id" = $3::uuid AND "gym_id" = $4::uuid`,
              [actor.userId, meta.referenceCode ?? null, payoutId, gymId],
            );
            const amountMinor = Math.max(0, Math.trunc(Number(locked.amount_minor ?? 0)));
            if (amountMinor > 0) {
              const ensureAcct = async (code: string, name: string, type: 'LIABILITY' | 'ASSET'): Promise<string> => {
                const pick = async (): Promise<string | undefined> =>
                  extractReturningRows<{ id: string }>(
                    await session.manager.query(
                      `SELECT "id" FROM "ledger_accounts" WHERE "gym_id" = $1::uuid AND "code" = $2 AND "deleted_at" IS NULL LIMIT 1`,
                      [gymId, code],
                    ),
                  )[0]?.id;
                const existingId = await pick();
                if (existingId) return existingId;
                const createdId = extractReturningRows<{ id: string }>(
                  await session.manager.query(
                    `INSERT INTO "ledger_accounts" ("gym_id", "code", "name", "account_type", "is_system")
                     VALUES ($1::uuid, $2, $3, $4::"ledger_account_type_enum", true)
                     ON CONFLICT DO NOTHING RETURNING "id"`,
                    [gymId, code, name, type],
                  ),
                )[0]?.id;
                const resolved = createdId ?? (await pick());
                if (!resolved) {
                  throw new InternalServerErrorException({
                    message: 'Required ledger account could not be initialized.',
                    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
                    errorCode: 'FINANCE_LEDGER.ACCOUNT.INIT_FAILED',
                    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                  });
                }
                return resolved;
              };
              const liabAcctId = await ensureAcct('PAYOUT_PAYABLE', 'Payouts Payable', 'LIABILITY');
              const assetAcctId = await ensureAcct('CASH_BANK', 'Cash and Bank Clearing', 'ASSET');
              const journalId = generateUuidV4();
              const narration = `Payout settled ${meta.referenceCode ?? payoutId.slice(0, 8).toUpperCase()}`.slice(0, 300);
              await session.manager.query(
                `INSERT INTO "ledger_entries"
                   ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
                    "entry_type", "reference_type", "reference_id", "narration")
                 VALUES
                   ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'DEBIT'::"ledger_entry_direction_enum", $6::bigint, $7,
                    'PAYOUT_SETTLED', 'PAYOUT', $8::uuid, $9),
                   ($1::uuid, $2::uuid, $3::uuid, $5::uuid, 'CREDIT'::"ledger_entry_direction_enum", $6::bigint, $7,
                    'PAYOUT_SETTLED', 'PAYOUT', $8::uuid, $9)`,
                [gymId, locked.branch_id, journalId, liabAcctId, assetAcctId, String(amountMinor), locked.currency, payoutId, narration],
              );
            }
          } else {
            await session.manager.query(
              `UPDATE "payouts"
               SET "status" = 'FAILED'::"payouts_status_enum",
                   "approved_by_user_id" = $1::uuid,
                   "approved_at" = now(),
                   "rejection_reason" = $2,
                   "updated_at" = now()
               WHERE "id" = $3::uuid AND "gym_id" = $4::uuid`,
              [actor.userId, meta.reason ?? null, payoutId, gymId],
            );
          }

          const eventName = nextStatus === 'PAID' ? 'FINANCE.PAYOUT.SETTLED' : 'FINANCE.PAYOUT.REJECTED';
          const payload = {
            payoutId,
            branchId: locked.branch_id,
            previousStatus: locked.status,
            status: nextStatus,
            amountMinor: Number(locked.amount_minor),
            currency: locked.currency,
            referenceCode: meta.referenceCode ?? locked.reference_code ?? null,
            reason: meta.reason ?? null,
          };
          await session.manager.getRepository(EventsOutboxEntity).insert({
            eventId: generateUuidV4(),
            eventName,
            eventVersion: 1,
            gymId,
            branchId: locked.branch_id,
            aggregateId: payoutId,
            correlationId: requestId,
            occurredAt: new Date(),
            payload: payload as QueryDeepPartialEntity<Record<string, unknown>>,
            status: OutboxEventStatus.PENDING,
            attempts: 0,
            publishedAt: null,
            lastError: null,
          });
          await session.manager.getRepository(AuditLogEntity).insert({
            gymId,
            branchId: locked.branch_id,
            actorId: actor.userId,
            actorRole: actor.role,
            action: eventName,
            entityType: 'payouts',
            entityId: payoutId,
            oldValue: { status: locked.status } as QueryDeepPartialEntity<Record<string, unknown>>,
            newValue: payload as QueryDeepPartialEntity<Record<string, unknown>>,
            correlationId: requestId,
            ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
          });
        });

        await this.bumpCachesAfterCommit(gymId);
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: nextStatus === 'PAID' ? 'Payout settled successfully.' : 'Payout rejected.',
            data: { id: payoutId, status: nextStatus },
            requestId,
          },
        };
      },
    );
  }
}
