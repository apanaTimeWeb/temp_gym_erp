// RESPONSIBILITY: Transactional TENANT_DB writes for salary_advances, double-entry ledger postings, events_outbox, and audit_logs (Rules 8A.1, 30, 50, 99, 119).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (atomically posts ledger_entries via BUG-0261).

import { HttpStatus, Injectable, InternalServerErrorException } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SALARY_ADVANCE_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-constants/admin-finance-salary-advance-management.constants';
import { SalaryAdvanceEntity } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/salary-advance.entity';

import type { AdvanceAuditEventInput } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-types/admin-finance-salary-advance-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository operating strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminFinanceSalaryAdvanceManagementWriteRepository {
  /** Inserts one salary advance record and returns its UUID. */
  async insertAdvance(
    manager: EntityManager,
    values: QueryDeepPartialEntity<SalaryAdvanceEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(SalaryAdvanceEntity).insert(values);
    const id = res.identifiers[0]?.id;
    if (!id) {
      throw new InternalServerErrorException({
        message: 'Salary advance record could not be created.',
        error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    }
    return String(id);
  }

  /** Posts balanced ADVANCE_GIVEN double-entry journal inside caller transaction (Rule 119, BUG-0261). */
  async postAdvanceLedgerJournal(
    manager: EntityManager,
    input: {
      gymId: string; branchId: string; staffId: string; advanceId: string;
      amountMinor: number; currency: string; paymentMethod: string | null; narration: string | null;
    },
  ): Promise<string> {
    const ensure = async (code: string, name: string, type: 'ASSET'): Promise<string> => {
      await manager.query(
        `INSERT INTO "ledger_accounts" ("gym_id","code","name","account_type","is_system")
         VALUES ($1::uuid,$2,$3,$4::"ledger_account_type_enum",true)
         ON CONFLICT ("gym_id","code") WHERE "deleted_at" IS NULL DO NOTHING`,
        [input.gymId, code, name, type],
      );
      const rows = extractReturningRows<{ id: string }>(
        await manager.query(
          `SELECT "id" FROM "ledger_accounts" WHERE "gym_id" = $1::uuid AND "code" = $2 AND "deleted_at" IS NULL LIMIT 1`,
          [input.gymId, code],
        ),
      );
      if (!rows[0]?.id) {
        throw new InternalServerErrorException({
          message: `Required ledger account "${code}" could not be resolved.`,
          error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
          errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR,
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        });
      }
      return rows[0].id;
    };
    const [advAccId, cashAccId] = await Promise.all([
      ensure('STAFF_ADVANCE', 'Staff Salary Advances', 'ASSET'),
      ensure('CASH_BANK', 'Cash and Bank Clearing', 'ASSET'),
    ]);
    const journalId = generateUuidV4();
    const legSql = `INSERT INTO "ledger_entries" ("gym_id","branch_id","journal_id","account_id","direction","amount_minor","currency","entry_type","reference_type","reference_id","staff_id","payment_method","narration")
      VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::"ledger_entry_direction_enum",$6::bigint,$7,'ADVANCE_GIVEN','SALARY_ADVANCE',$8::uuid,$9::uuid,$10,$11)`;
    await manager.query(legSql, [input.gymId, input.branchId, journalId, advAccId, 'DEBIT', String(input.amountMinor), input.currency, input.advanceId, input.staffId, input.paymentMethod, input.narration]);
    await manager.query(legSql, [input.gymId, input.branchId, journalId, cashAccId, 'CREDIT', String(input.amountMinor), input.currency, input.advanceId, null, input.paymentMethod, input.narration]);
    return journalId;
  }

  /** Appends immutable outbox event + redacted audit log atomically inside caller transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: AdvanceAuditEventInput,
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.aggregateId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.eventPayload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);

    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: SALARY_ADVANCE_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
