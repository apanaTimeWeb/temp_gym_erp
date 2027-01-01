// RESPONSIBILITY: Atomic orchestrator for payroll generate/create/update/status & staff advance/due ledger mutations (Rules 8, 103, 109, 119).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + balanced ledger + outbox + audit).
// ARCHITECTURE-EXCEPTION: Rule 75 [cohesive transactional payroll+advance+due orchestrator, 312 lines (1.04x ceiling); FIFO helper extracted as settleDueInTx] [2027-06-30]

import { BadRequestException, ConflictException, ForbiddenException, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import { MANAGER_PAYROLL_LEDGER_EVENTS } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger-events.constants';
import {
  LEDGER_ENTRY_TYPES,
  PAYROLL_LEDGER_ACCOUNTS,
  PAYROLL_LEDGER_LIMITS,
  PAYROLL_LEDGER_MESSAGES,
  PAYROLL_LEDGER_PATTERNS,
  type PayrollPaymentModeCode,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';
import {
  computePayrollAmounts,
  isPgUniqueViolation,
  normalizePayrollPaymentMode,
  normalizePayrollStatus,
  toNonNegInt,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-domain/manager-payroll-and-ledger.domain';
import {
  PayrollAmountExceedsDueException,
  PayrollDuplicateException,
  PayrollInvalidAmountException,
  PayrollInvalidIdException,
  PayrollInvalidPaymentModeException,
  PayrollInvalidStatusException,
  PayrollOperationFailedException,
  PayrollRecordNotFoundException,
  PayrollStaffNotFoundException,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-exceptions/manager-payroll-and-ledger.exceptions';
import { toPayrollWire } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-mappers/manager-payroll-and-ledger.mapper';
import { ManagerPayrollAndLedgerLedgerWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-ledger-write.repository';
import { ManagerPayrollAndLedgerPayrollWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-payroll-write.repository';
import { ManagerPayrollAndLedgerReadRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-read.repository';

import type {
  CreatePayrollDto,
  GeneratePayrollsDto,
  RecordStaffLedgerPaymentDto,
  UpdatePayrollDto,
  UpdatePayrollStatusDto,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-dto/manager-payroll-and-ledger-write.dto';
import type { PayrollWire } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-types/manager-payroll-and-ledger.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { EntityManager } from 'typeorm';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };
type AcctDef = { code: string; name: string; type: 'ASSET' | 'LIABILITY' | 'REVENUE' | 'EXPENSE' };

/** Coordinates all 6 idempotent payroll and double-entry staff ledger mutations. */
@Injectable()
export class ManagerPayrollAndLedgerOrchestratorService {
  private readonly logger = new Logger(ManagerPayrollAndLedgerOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: ManagerPayrollAndLedgerReadRepository,
    private readonly payrollWriteRepo: ManagerPayrollAndLedgerPayrollWriteRepository,
    private readonly ledgerWriteRepo: ManagerPayrollAndLedgerLedgerWriteRepository,
  ) {}

  async generatePayrolls(actor: AuthenticatedActor, dto: GeneratePayrollsDto, idempotencyKey?: string): Promise<IdempotencyResult<ApiBody<{ payrolls: PayrollWire[] }>>> {
    const { gymId, branchId, requestId } = this.ctx();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/hr/payrolls/generate', idempotencyKey, payload: dto },
      async () => {
        try {
          const payrolls = await this.unitOfWork.execute(ds, async (session) => {
            const staffRows = await this.payrollWriteRepo.findStaffMissingPayroll(session.manager, gymId, branchId, dto.month);
            if (staffRows.length === 0) return [];
            const expAcc = await this.ensureAcc(session.manager, gymId, PAYROLL_LEDGER_ACCOUNTS.SALARY_EXPENSE);
            const payAcc = await this.ensureAcc(session.manager, gymId, PAYROLL_LEDGER_ACCOUNTS.STAFF_PAYABLE);
            const created: PayrollWire[] = [];
            for (const s of staffRows) {
              const totalMinor = toNonNegInt(s.salary_minor);
              const currency = s.currency || PAYROLL_LEDGER_LIMITS.DEFAULT_CURRENCY;
              const id = await this.payrollWriteRepo.insertPayroll(session.manager, {
                gymId, branchId, staffId: s.id, periodMonth: dto.month, totalMinor, paidMinor: 0, pendingMinor: totalMinor,
                currency, status: 'PENDING', paidAt: null, paymentMode: null, notes: null,
              });
              if (totalMinor > 0) {
                await this.postPair(session.manager, gymId, branchId, expAcc, payAcc, null, s.id, totalMinor, currency, LEDGER_ENTRY_TYPES.SALARY_GENERATED, 'PAYROLL', id, null, `Payroll generated for ${dto.month}`);
              }
              await this.emitAudit(session.manager, actor, gymId, branchId, requestId, MANAGER_PAYROLL_LEDGER_EVENTS.PAYROLL_GENERATED, 'payrolls', id, null, { staffId: s.id, month: dto.month, totalMinor });
              const row = await this.readRepo.findPayrollById(gymId, branchId, id, session.manager);
              if (row) created.push(toPayrollWire(row));
            }
            return created;
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: PAYROLL_LEDGER_MESSAGES.PAYROLL_GENERATED, data: { payrolls }, requestId } };
        } catch (error) {
          return this.rethrowSafe('generatePayrolls', error);
        }
      },
    );
  }

  async createPayroll(actor: AuthenticatedActor, dto: CreatePayrollDto, idempotencyKey?: string): Promise<IdempotencyResult<ApiBody<PayrollWire>>> {
    const { gymId, branchId, requestId } = this.ctx();
    const mode = this.parseMode(dto.paymentMode);
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/hr/payrolls', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const staff = await this.payrollWriteRepo.lockActiveStaff(session.manager, gymId, branchId, dto.staffId);
            if (!staff) throw new PayrollStaffNotFoundException();
            const amounts = computePayrollAmounts(dto.netPayable ?? dto.amount ?? toNonNegInt(staff.salary_minor), dto.paidAmount ?? 0);
            if (!amounts) throw new PayrollInvalidAmountException();
            this.assertNotSelfDisbursement(actor, staff.user_id, amounts.paidMinor > 0, 'Managers cannot self-approve or disburse their own payroll.');
            const currency = staff.currency || PAYROLL_LEDGER_LIMITS.DEFAULT_CURRENCY;
            const id = await this.payrollWriteRepo.insertPayroll(session.manager, {
              gymId, branchId, staffId: staff.id, periodMonth: dto.month,
              totalMinor: amounts.totalMinor, paidMinor: amounts.paidMinor, pendingMinor: amounts.pendingMinor,
              currency, status: amounts.status, paidAt: amounts.paidMinor > 0 ? (dto.paidAt ? new Date(dto.paidAt) : new Date()) : null,
              paymentMode: mode, notes: dto.notes ?? null,
            });
            if (amounts.totalMinor > 0) {
              const expAcc = await this.ensureAcc(session.manager, gymId, PAYROLL_LEDGER_ACCOUNTS.SALARY_EXPENSE);
              const payAcc = await this.ensureAcc(session.manager, gymId, PAYROLL_LEDGER_ACCOUNTS.STAFF_PAYABLE);
              await this.postPair(session.manager, gymId, branchId, expAcc, payAcc, null, staff.id, amounts.totalMinor, currency, LEDGER_ENTRY_TYPES.SALARY_GENERATED, 'PAYROLL', id, null, `Payroll created for ${dto.month}`);
              if (amounts.paidMinor > 0) {
                const cashAcc = await this.ensureAcc(session.manager, gymId, PAYROLL_LEDGER_ACCOUNTS.CASH_BANK);
                await this.postPair(session.manager, gymId, branchId, payAcc, cashAcc, staff.id, null, amounts.paidMinor, currency, LEDGER_ENTRY_TYPES.SALARY_PAID, 'PAYROLL', id, mode, `Initial salary payment for ${dto.month}`);
              }
            }
            await this.emitAudit(session.manager, actor, gymId, branchId, requestId, MANAGER_PAYROLL_LEDGER_EVENTS.PAYROLL_CREATED, 'payrolls', id, null, { staffId: staff.id, month: dto.month, totalMinor: amounts.totalMinor, paidMinor: amounts.paidMinor });
            const row = await this.readRepo.findPayrollById(gymId, branchId, id, session.manager);
            if (!row) throw new PayrollOperationFailedException();
            return toPayrollWire(row);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: PAYROLL_LEDGER_MESSAGES.PAYROLL_CREATED, data, requestId } };
        } catch (error) {
          return this.rethrowSafe('createPayroll', error);
        }
      },
    );
  }

  async updatePayroll(actor: AuthenticatedActor, id: string, dto: UpdatePayrollDto, idempotencyKey?: string, endpointOverride?: string, requirePartial?: boolean): Promise<IdempotencyResult<ApiBody<PayrollWire>>> {
    if (!PAYROLL_LEDGER_PATTERNS.UUID.test(id)) throw new PayrollInvalidIdException('Invalid payroll ID.');
    const mode = dto.paymentMode ? this.parseMode(dto.paymentMode) : undefined;
    const { gymId, branchId, requestId } = this.ctx();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: endpointOverride ?? `PATCH /api/v1/manager/hr/payrolls/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.payrollWriteRepo.lockPayrollById(session.manager, gymId, branchId, id);
            if (!locked) throw new PayrollRecordNotFoundException();
            const prevTotal = toNonNegInt(locked.total_minor);
            const prevPaid = toNonNegInt(locked.paid_minor);
            if (requirePartial && (prevPaid <= 0 || prevPaid >= prevTotal)) {
              throw new ConflictException({
                message: 'Payroll can only be marked PARTIAL when paid amount is strictly between 0 and total.',
                error: 'CONFLICT',
                errorCode: 'PAYROLL.STATUS.INVALID_TRANSITION',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            const amounts = computePayrollAmounts(dto.netPayable ?? dto.amount ?? prevTotal, dto.paidAmount ?? prevPaid);
            if (!amounts) throw new PayrollInvalidAmountException();
            if ((locked.status === 'PAID' && amounts.status !== 'PAID') || amounts.paidMinor < prevPaid) {
              throw new ConflictException({
                message: 'Paid payroll amounts cannot be reverted or reduced without a reversal workflow.',
                error: 'CONFLICT',
                errorCode: 'PAYROLL.PAYMENT.REVERSAL_REQUIRED',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            const nextMode = mode !== undefined ? mode : locked.payment_mode;
            const nextNotes = dto.notes ?? locked.notes;
            if (amounts.totalMinor === prevTotal && amounts.paidMinor === prevPaid && amounts.status === locked.status && nextMode === locked.payment_mode && nextNotes === locked.notes) {
              const unchanged = await this.readRepo.findPayrollById(gymId, branchId, id, session.manager);
              if (!unchanged) throw new PayrollRecordNotFoundException();
              return toPayrollWire(unchanged);
            }
            const parsedPaidAt = dto.paidAt ? new Date(dto.paidAt) : (locked.paid_at ? new Date(locked.paid_at) : new Date());
            const deltaPaid = amounts.paidMinor - prevPaid;
            if (actor.role === UserRole.MANAGER && deltaPaid > 0) {
              const ownerRows = (await session.manager.query(
                `SELECT "user_id" FROM "staff" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
                [gymId, locked.staff_id],
              )) as Array<{ user_id?: string | null }>;
              this.assertNotSelfDisbursement(
                actor,
                ownerRows[0]?.user_id ?? null,
                true,
                'Managers cannot self-approve or disburse their own payroll.',
              );
            }
            const ok = await this.payrollWriteRepo.updatePayroll(session.manager, gymId, branchId, id, {
              totalMinor: amounts.totalMinor, paidMinor: amounts.paidMinor, pendingMinor: amounts.pendingMinor,
              status: amounts.status, paidAt: amounts.paidMinor > 0 ? (Number.isNaN(parsedPaidAt.getTime()) ? new Date() : parsedPaidAt) : null,
              paymentMode: nextMode, notes: dto.notes ?? locked.notes,
            });
            if (!ok) throw new PayrollRecordNotFoundException();
            if (deltaPaid !== 0) {
              const payAcc = await this.ensureAcc(session.manager, gymId, PAYROLL_LEDGER_ACCOUNTS.STAFF_PAYABLE);
              const cashAcc = await this.ensureAcc(session.manager, gymId, PAYROLL_LEDGER_ACCOUNTS.CASH_BANK);
              if (deltaPaid > 0) await this.postPair(session.manager, gymId, branchId, payAcc, cashAcc, locked.staff_id, null, deltaPaid, locked.currency, LEDGER_ENTRY_TYPES.SALARY_PAID, 'PAYROLL', id, nextMode, `Payroll payment update (${locked.period_month})`);
              else await this.postPair(session.manager, gymId, branchId, cashAcc, payAcc, null, locked.staff_id, -deltaPaid, locked.currency, LEDGER_ENTRY_TYPES.SALARY_PAID, 'PAYROLL_REVERSAL', id, nextMode, `Payroll payment reversal (${locked.period_month})`);
            }
            await this.emitAudit(session.manager, actor, gymId, branchId, requestId, MANAGER_PAYROLL_LEDGER_EVENTS.PAYROLL_UPDATED, 'payrolls', id, { totalMinor: prevTotal, paidMinor: prevPaid, status: locked.status }, { totalMinor: amounts.totalMinor, paidMinor: amounts.paidMinor, status: amounts.status });
            const row = await this.readRepo.findPayrollById(gymId, branchId, id, session.manager);
            if (!row) throw new PayrollRecordNotFoundException();
            return toPayrollWire(row);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: PAYROLL_LEDGER_MESSAGES.PAYROLL_UPDATED, data, requestId } };
        } catch (error) {
          return this.rethrowSafe('updatePayroll', error);
        }
      },
    );
  }

  async updatePayrollStatus(actor: AuthenticatedActor, id: string, dto: UpdatePayrollStatusDto, idempotencyKey?: string): Promise<IdempotencyResult<ApiBody<PayrollWire>>> {
    const status = normalizePayrollStatus(dto.status);
    if (!status) throw new PayrollInvalidStatusException();
    if (!PAYROLL_LEDGER_PATTERNS.UUID.test(id)) throw new PayrollInvalidIdException('Invalid payroll ID.');
    const { gymId, branchId } = this.ctx();
    const row = await this.readRepo.findPayrollById(gymId, branchId, id);
    if (!row) throw new PayrollRecordNotFoundException();
    const totalMinor = toNonNegInt(row.total_minor);
    const currentPaid = toNonNegInt(row.paid_minor);
    const paidAmount = status === 'PAID' ? totalMinor : (status === 'PENDING' ? 0 : currentPaid);
    return this.updatePayroll(actor, id, { paidAmount }, idempotencyKey, `PATCH /api/v1/manager/hr/payrolls/${id}/status`, status === 'PARTIAL');
  }

  async giveAdvance(actor: AuthenticatedActor, dto: RecordStaffLedgerPaymentDto, idempotencyKey?: string): Promise<IdempotencyResult<ApiBody<{ advanceAmount: number }>>> {
    const { gymId, branchId, requestId } = this.ctx();
    const mode = this.parseMode(dto.paymentMode);
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/hr/ledger/advance', idempotencyKey, payload: dto },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const staff = await this.payrollWriteRepo.lockActiveStaff(session.manager, gymId, branchId, dto.staffId);
            if (!staff) throw new PayrollStaffNotFoundException();
            this.assertNotSelfDisbursement(actor, staff.user_id, true, 'Managers cannot self-disburse their own salary advance.');
            const currency = staff.currency || PAYROLL_LEDGER_LIMITS.DEFAULT_CURRENCY;
            const advId = await this.ledgerWriteRepo.insertDisbursedAdvance(session.manager, { gymId, branchId, staffId: staff.id, amountMinor: dto.amount, currency, notes: dto.notes ?? null, paymentMode: mode, referenceCode: dto.referenceNo ?? null, actorId: actor.userId });
            const advAcc = await this.ensureAcc(session.manager, gymId, PAYROLL_LEDGER_ACCOUNTS.STAFF_ADVANCE);
            const cashAcc = await this.ensureAcc(session.manager, gymId, PAYROLL_LEDGER_ACCOUNTS.CASH_BANK);
            await this.postPair(session.manager, gymId, branchId, advAcc, cashAcc, staff.id, null, dto.amount, currency, LEDGER_ENTRY_TYPES.ADVANCE_GIVEN, 'SALARY_ADVANCE', advId, mode, dto.notes ?? 'Salary advance disbursed');
            await this.emitAudit(session.manager, actor, gymId, branchId, requestId, MANAGER_PAYROLL_LEDGER_EVENTS.ADVANCE_GIVEN, 'salary_advances', advId, null, { staffId: staff.id, amountMinor: dto.amount, currency });
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: PAYROLL_LEDGER_MESSAGES.ADVANCE_RECORDED, data: { advanceAmount: dto.amount }, requestId } };
        } catch (error) {
          return this.rethrowSafe('giveAdvance', error);
        }
      },
    );
  }

  async payDue(actor: AuthenticatedActor, dto: RecordStaffLedgerPaymentDto, idempotencyKey?: string): Promise<IdempotencyResult<ApiBody<{ paidAmount: number }>>> {
    const { gymId, branchId, requestId } = this.ctx();
    const mode = this.parseMode(dto.paymentMode);
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/hr/ledger/paydue', idempotencyKey, payload: dto },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (s) => this.settleDueInTx(s.manager, actor, gymId, branchId, requestId, dto, mode));
          return { statusCode: HttpStatus.OK, body: { success: true, message: PAYROLL_LEDGER_MESSAGES.DUE_PAID, data: { paidAmount: dto.amount }, requestId } };
        } catch (error) {
          return this.rethrowSafe('payDue', error);
        }
      },
    );
  }

  private async settleDueInTx(manager: EntityManager, actor: AuthenticatedActor, gymId: string, branchId: string, requestId: string, dto: RecordStaffLedgerPaymentDto, mode: PayrollPaymentModeCode | null): Promise<void> {
    const staff = await this.payrollWriteRepo.lockActiveStaff(manager, gymId, branchId, dto.staffId);
    if (!staff) throw new PayrollStaffNotFoundException();
    this.assertNotSelfDisbursement(actor, staff.user_id, true, 'Managers cannot self-disburse their own due settlement.');
    const currency = staff.currency || PAYROLL_LEDGER_LIMITS.DEFAULT_CURRENCY;
    const openDues = await this.ledgerWriteRepo.lockOpenDuesByStaff(manager, gymId, staff.id, currency);
    const openTotal = openDues.reduce((s, d) => s + Math.max(0, toNonNegInt(d.due_minor) - toNonNegInt(d.settled_minor)), 0);
    const pendingRows = await this.ledgerWriteRepo.lockPendingPayrollsByStaff(manager, gymId, branchId, staff.id);
    if (dto.amount > Math.max(openTotal, pendingRows.reduce((s, r) => s + toNonNegInt(r.pending_minor), 0))) throw new PayrollAmountExceedsDueException();
    let remP = dto.amount;
    for (const p of pendingRows) {
      if (remP <= 0) break;
      const take = Math.min(toNonNegInt(p.pending_minor), remP); remP -= take;
      const paid = toNonNegInt(p.paid_minor) + take; const total = toNonNegInt(p.total_minor); const pend = total - paid;
      await this.payrollWriteRepo.updatePayroll(manager, gymId, branchId, p.id, { totalMinor: total, paidMinor: paid, pendingMinor: pend, status: pend === 0 ? 'PAID' : 'PARTIAL', paidAt: new Date(), paymentMode: mode ?? p.payment_mode, notes: p.notes });
    }
    let dueId = '';
    if (openDues.length > 0) {
      let remD = dto.amount;
      for (const d of openDues) {
        if (remD <= 0) break;
        const take = Math.min(Math.max(0, toNonNegInt(d.due_minor) - toNonNegInt(d.settled_minor)), remD); remD -= take;
        const nextS = toNonNegInt(d.settled_minor) + take;
        await this.ledgerWriteRepo.updateSettledDueRow(manager, { id: d.id, gymId, settledMinor: nextS, status: nextS >= toNonNegInt(d.due_minor) ? 'SETTLED' : 'PARTIAL', notes: dto.notes ?? null, paymentMode: mode, referenceCode: dto.referenceNo ?? null, actorId: actor.userId });
        if (!dueId) dueId = d.id;
      }
    } else {
      dueId = await this.ledgerWriteRepo.insertSettledDueRecord(manager, { gymId, branchId, staffId: staff.id, amountMinor: dto.amount, currency, notes: dto.notes ?? null, paymentMode: mode, referenceCode: dto.referenceNo ?? null, actorId: actor.userId });
    }
    const [payAcc, cashAcc] = await Promise.all([this.ensureAcc(manager, gymId, PAYROLL_LEDGER_ACCOUNTS.STAFF_PAYABLE), this.ensureAcc(manager, gymId, PAYROLL_LEDGER_ACCOUNTS.CASH_BANK)]);
    await this.postPair(manager, gymId, branchId, payAcc, cashAcc, staff.id, null, dto.amount, currency, LEDGER_ENTRY_TYPES.DUE_PAID, 'STAFF_DUE', dueId, mode, dto.notes ?? 'Staff due settled');
    await this.emitAudit(manager, actor, gymId, branchId, requestId, MANAGER_PAYROLL_LEDGER_EVENTS.DUE_PAID, 'staff_dues', dueId, null, { staffId: staff.id, amountMinor: dto.amount, currency });
  }

  private assertNotSelfDisbursement(actor: AuthenticatedActor, staffUserId: string | null | undefined, hasDisbursement: boolean, message: string): void {
    if (actor.role === UserRole.MANAGER && hasDisbursement && staffUserId && staffUserId === actor.userId) {
      throw new ForbiddenException({ message, error: 'FORBIDDEN', errorCode: 'PAYROLL.SELF_APPROVAL.FORBIDDEN', statusCode: HttpStatus.FORBIDDEN });
    }
  }

  private ctx(): { gymId: string; branchId: string; requestId: string } {
    return { gymId: this.tenantContext.getGymId(), branchId: this.tenantContext.getBranchId(), requestId: this.tenantContext.getRequestId() };
  }

  private parseMode(raw?: string): PayrollPaymentModeCode | null {
    if (!raw) return null;
    const mode = normalizePayrollPaymentMode(raw);
    if (!mode) throw new PayrollInvalidPaymentModeException();
    return mode;
  }

  private ensureAcc(m: EntityManager, gymId: string, a: AcctDef): Promise<string> {
    return this.ledgerWriteRepo.ensureSystemAccount(m, gymId, a.code, a.name, a.type);
  }

  private postPair(m: EntityManager, gymId: string, branchId: string, debitAccountId: string, creditAccountId: string, debitStaffId: string | null, creditStaffId: string | null, amountMinor: number, currency: string, entryType: string, referenceType: string, referenceId: string, paymentMethod: PayrollPaymentModeCode | null, narration: string): Promise<string> {
    return this.ledgerWriteRepo.postBalancedJournal(m, { gymId, branchId, debitAccountId, creditAccountId, debitStaffId, creditStaffId, amountMinor, currency, entryType, referenceType, referenceId, paymentMethod, narration });
  }

  private emitAudit(m: EntityManager, actor: AuthenticatedActor, gymId: string, branchId: string, correlationId: string, eventName: string, entityType: string, aggregateId: string, oldValue: Record<string, unknown> | null, newValue: Record<string, unknown>): Promise<void> {
    return this.payrollWriteRepo.recordEventAndAudit(m, { eventName, gymId, branchId, aggregateId, actorId: actor.userId, actorRole: actor.role, correlationId, entityType, oldValue, newValue, eventPayload: { aggregateId, ...newValue } });
  }

  private rethrowSafe(op: string, error: unknown): never {
    if (error instanceof HttpException) throw error;
    if (isPgUniqueViolation(error)) throw new PayrollDuplicateException();
    const pgCode =
      typeof error === 'object' && error !== null
        ? ((error as { code?: unknown; driverError?: { code?: unknown } }).code ??
          (error as { driverError?: { code?: unknown } }).driverError?.code)
        : undefined;
    if (pgCode === '23514') {
      throw new PayrollInvalidAmountException();
    }
    if (pgCode === '22007' || pgCode === '22008') {
      throw new BadRequestException({
        message: 'Invalid date or month format.',
        error: 'VALIDATION_ERROR',
        errorCode: 'PAYROLL.PERIOD.INVALID_MONTH',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    this.logger.error(`[payroll-and-ledger:${op}] requestId=${this.tenantContext.getRequestId()}`, error instanceof Error ? error.stack : undefined);
    throw new PayrollOperationFailedException();
  }
}
