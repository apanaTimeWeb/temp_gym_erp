// RESPONSIBILITY: Atomic Admin expense approve/reject workflow with FOR UPDATE, audit/outbox, durable PG idempotency, and post-commit cache invalidation (Rules 8B, 103, 106).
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
  EXPENSES_CACHE_CONFIG,
  EXPENSES_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-constants/admin-finance-expenses.constants';
import { ExpensesInvalidIdException } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-exceptions/admin-finance-expenses.exceptions';

import type { AdminExpenseDecisionDto } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-dto/admin-finance-expenses-decision.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface LockedExpenseRow {
  id: string;
  branch_id: string;
  status: string;
  notes: string | null;
  amount_minor: number | string;
  currency: string;
}

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

const DECIDABLE_EXPENSE_STATUSES = new Set(['PENDING']);

/** Executes atomic Admin approval or rejection for PENDING tenant expenses. */
@Injectable()
export class AdminFinanceExpensesCommandService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpCachesAfterCommit(gymId: string): Promise<void> {
    const version = generateUuidV4();
    await Promise.all([
      this.redisCache.set(
        this.redisCache.buildKey(EXPENSES_CACHE_CONFIG.NAMESPACE, gymId, 'ver'),
        version,
        EXPENSES_CACHE_CONFIG.VERSION_TTL_SECONDS,
      ),
      this.redisCache.set(
        this.redisCache.buildKey(EXPENSES_CACHE_CONFIG.SUMMARY_NAMESPACE, gymId, 'ver'),
        version,
        EXPENSES_CACHE_CONFIG.VERSION_TTL_SECONDS,
      ),
    ]).catch(() => undefined);
  }

  async decideExpense(
    actor: AuthenticatedActor,
    expenseId: string,
    decision: 'APPROVED' | 'REJECTED',
    dto: AdminExpenseDecisionDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<{ id: string; status: string }>>> {
    if (!EXPENSES_PATTERNS.UUID.test(expenseId)) throw new ExpensesInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const endpoint = `PATCH /api/v1/admin/finance/expenses/${expenseId}/${decision === 'APPROVED' ? 'approve' : 'reject'}`;

    return this.idempotency.executeOnce<ApiBody<{ id: string; status: string }>>(
      {
        dataSource: ds,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint,
        idempotencyKey,
        payload: { expenseId, decision, reason: dto.reason ?? null },
      },
      async () => {
        await this.unitOfWork.execute(ds, async (session) => {
          const locked = extractReturningRows<LockedExpenseRow>(
            await session.manager.query(
              `SELECT "id", "branch_id", "status"::text AS "status", "notes", "amount_minor", "currency"
               FROM "expenses"
               WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
               LIMIT 1 FOR UPDATE`,
              [expenseId, gymId],
            ),
          )[0];
          if (!locked) {
            throw new NotFoundException({
              message: 'Expense not found for this gym.',
              error: ERROR_CATEGORIES.NOT_FOUND,
              errorCode: 'EXPENSES.RECORD.NOT_FOUND',
              statusCode: HttpStatus.NOT_FOUND,
            });
          }
          if (!DECIDABLE_EXPENSE_STATUSES.has(locked.status)) {
            throw new ConflictException({
              message: `Expense in status ${locked.status} cannot be updated.`,
              error: ERROR_CATEGORIES.CONFLICT,
              errorCode: 'EXPENSES.STATUS.INVALID_TRANSITION',
              statusCode: HttpStatus.CONFLICT,
            });
          }

          const noteSuffix = dto.reason?.trim()
            ? `[${decision}: ${dto.reason.trim()}]`
            : null;
          const nextNotes = noteSuffix
            ? [locked.notes?.trim(), noteSuffix].filter(Boolean).join(' ').slice(0, 500)
            : locked.notes;

          await session.manager.query(
            `UPDATE "expenses"
             SET "status" = $1::"expenses_status_enum",
                 "approved_by_user_id" = $2::uuid,
                 "notes" = $3,
                 "updated_at" = now()
             WHERE "id" = $4::uuid AND "gym_id" = $5::uuid`,
            [decision, actor.userId, nextNotes, expenseId, gymId],
          );

          const amountMinor = Math.max(0, Math.trunc(Number(locked.amount_minor ?? 0)));
          if (decision === 'APPROVED' && amountMinor > 0) {
            const ensureAcct = async (code: string, name: string, type: 'EXPENSE' | 'ASSET'): Promise<string> => {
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
            const expAcctId = await ensureAcct('EXP_OPERATING', 'Operating Expenses', 'EXPENSE');
            const assetAcctId = await ensureAcct('CASH_BANK', 'Cash and Bank Clearing', 'ASSET');
            const journalId = generateUuidV4();
            const narration = `Approved expense ${expenseId.slice(0, 8).toUpperCase()}`;
            await session.manager.query(
              `INSERT INTO "ledger_entries"
                 ("gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor", "currency",
                  "entry_type", "reference_type", "reference_id", "narration")
               VALUES
                 ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'DEBIT'::"ledger_entry_direction_enum", $6::bigint, $7,
                  'EXPENSE_APPROVED', 'EXPENSE', $8::uuid, $9),
                 ($1::uuid, $2::uuid, $3::uuid, $5::uuid, 'CREDIT'::"ledger_entry_direction_enum", $6::bigint, $7,
                  'EXPENSE_APPROVED', 'EXPENSE', $8::uuid, $9)`,
              [gymId, locked.branch_id, journalId, expAcctId, assetAcctId, String(amountMinor), locked.currency, expenseId, narration],
            );
          }

          const actionName = decision === 'APPROVED' ? 'FINANCE.EXPENSE.APPROVED' : 'FINANCE.EXPENSE.REJECTED';
          const payload = {
            expenseId,
            branchId: locked.branch_id,
            previousStatus: locked.status,
            status: decision,
            amountMinor: Number(locked.amount_minor),
            currency: locked.currency,
            reason: dto.reason ?? null,
          };
          await session.manager.getRepository(EventsOutboxEntity).insert({
            eventId: generateUuidV4(),
            eventName: actionName,
            eventVersion: 1,
            gymId,
            branchId: locked.branch_id,
            aggregateId: expenseId,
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
            action: actionName,
            entityType: 'expenses',
            entityId: expenseId,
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
            message: decision === 'APPROVED' ? 'Expense approved successfully.' : 'Expense rejected successfully.',
            data: { id: expenseId, status: decision },
            requestId,
          },
        };
      },
    );
  }
}
