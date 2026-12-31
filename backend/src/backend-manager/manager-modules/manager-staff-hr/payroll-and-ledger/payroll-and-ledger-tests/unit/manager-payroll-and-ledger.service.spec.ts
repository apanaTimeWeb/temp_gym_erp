// RESPONSIBILITY: Unit specs for PayrollAndLedger query & orchestrator services (Gates 1, 3, 4, 6, 8).
// FLOW: Jest -> verifies double-entry journals, FIFO due settlement, exceeds-due guard, auth denial, and idempotency replay header.

import {
  PayrollAmountExceedsDueException,
  PayrollInvalidAmountException,
  PayrollRecordNotFoundException,
  PayrollUnauthenticatedException,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-exceptions/manager-payroll-and-ledger.exceptions';
import { createPayrollLedgerTestHarness } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-tests/harness/payroll-and-ledger.harness';
import {
  SEED_BRANCH_ID,
  SEED_GYM_ID,
  SEED_IDEMPOTENCY_KEY,
  SEED_LEDGER_ROWS,
  SEED_MANAGER_ACTOR,
  SEED_PAYROLL_ID,
  SEED_PAYROLL_ROW,
  SEED_REQUEST_ID,
  SEED_STAFF_ID,
  SEED_STAFF_ROW,
  SEED_SUMMARY,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-tests/harness/payroll-and-ledger.seed';

import type { ManagerPayrollAndLedgerCommandController } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-controllers/manager-payroll-and-ledger-command.controller';
import type { ManagerPayrollAndLedgerQueryController } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-controllers/manager-payroll-and-ledger-query.controller';
import type { ManagerPayrollAndLedgerLedgerWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-ledger-write.repository';
import type { ManagerPayrollAndLedgerPayrollWriteRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-payroll-write.repository';
import type { ManagerPayrollAndLedgerReadRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-read.repository';
import type { ManagerPayrollAndLedgerOrchestratorService } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-services/manager-payroll-and-ledger-orchestrator.service';
import type { Response } from 'express';

interface BuiltPayrollHarness {
  queryController: ManagerPayrollAndLedgerQueryController;
  commandController: ManagerPayrollAndLedgerCommandController;
  orchestrator: ManagerPayrollAndLedgerOrchestratorService;
  readRepo: jest.Mocked<ManagerPayrollAndLedgerReadRepository>;
  payrollWriteRepo: jest.Mocked<ManagerPayrollAndLedgerPayrollWriteRepository>;
  ledgerWriteRepo: jest.Mocked<ManagerPayrollAndLedgerLedgerWriteRepository>;
}

function buildHarness(replayed = false): BuiltPayrollHarness {
  const readRepo = {
    findBusinessTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    findPayrolls: jest.fn().mockResolvedValue({ rows: [SEED_PAYROLL_ROW], total: 1 }),
    findPayrollById: jest.fn().mockResolvedValue(SEED_PAYROLL_ROW),
    getHrSummary: jest.fn().mockResolvedValue(SEED_SUMMARY),
    findLedgerByStaff: jest.fn().mockResolvedValue({ exists: true, rows: SEED_LEDGER_ROWS }),
  } as unknown as jest.Mocked<ManagerPayrollAndLedgerReadRepository>;
  const payrollWriteRepo = {
    lockActiveStaff: jest.fn().mockResolvedValue(SEED_STAFF_ROW),
    findStaffMissingPayroll: jest.fn().mockResolvedValue([SEED_STAFF_ROW]),
    lockPayrollById: jest.fn().mockResolvedValue(SEED_PAYROLL_ROW),
    insertPayroll: jest.fn().mockResolvedValue(SEED_PAYROLL_ID),
    updatePayroll: jest.fn().mockResolvedValue(true),
    recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<ManagerPayrollAndLedgerPayrollWriteRepository>;
  const ledgerWriteRepo = {
    ensureSystemAccount: jest.fn().mockResolvedValue('acc-1'),
    postBalancedJournal: jest.fn().mockResolvedValue('jrn-1'),
    insertDisbursedAdvance: jest.fn().mockResolvedValue('adv-1'),
    lockOpenDuesByStaff: jest.fn().mockResolvedValue([]),
    updateSettledDueRow: jest.fn().mockResolvedValue(undefined),
    lockPendingPayrollsByStaff: jest.fn().mockResolvedValue([SEED_PAYROLL_ROW]),
    insertSettledDueRecord: jest.fn().mockResolvedValue('due-1'),
  } as unknown as jest.Mocked<ManagerPayrollAndLedgerLedgerWriteRepository>;
  const tenantContext = {
    getGymId: jest.fn().mockReturnValue(SEED_GYM_ID),
    getBranchId: jest.fn().mockReturnValue(SEED_BRANCH_ID),
    getRequestId: jest.fn().mockReturnValue(SEED_REQUEST_ID),
  };
  const tenantDbManager = { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) };
  const unitOfWork = {
    execute: jest.fn().mockImplementation(async (_ds: unknown, work: (s: { manager: unknown }) => Promise<unknown>) => work({ manager: {} })),
  };
  const idempotency = {
    executeOnce: jest.fn().mockImplementation(async (_args: unknown, work: () => Promise<{ statusCode: number; body: unknown }>) => ({ ...(await work()), replayed })),
  };
  const h = createPayrollLedgerTestHarness({ tenantContext, tenantDbManager, unitOfWork, idempotency, readRepo, payrollWriteRepo, ledgerWriteRepo });
  return { queryController: h.queryController, commandController: h.commandController, orchestrator: h.orchestrator, readRepo, payrollWriteRepo, ledgerWriteRepo };
}

function mockRes(): Response {
  return { status: jest.fn().mockReturnThis(), setHeader: jest.fn().mockReturnThis() } as unknown as Response;
}

describe('ManagerPayrollAndLedger services & controllers', () => {
  it('lists payrolls with canonical PaginationMeta and honest zero deductions', async () => {
    const { queryController } = buildHarness();
    const res = await queryController.listPayrolls(SEED_MANAGER_ACTOR, {});
    expect(res.data.payrolls[0]?.deductions).toEqual({ tds: 0, pf: 0, esi: 0, other: 0 });
    expect(res.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false });
  });

  it('rejects unauthenticated requests and missing payroll detail records', async () => {
    const { queryController, readRepo } = buildHarness();
    await expect(queryController.getHrSummary(undefined, {})).rejects.toThrow(PayrollUnauthenticatedException);
    readRepo.findPayrollById.mockResolvedValueOnce(null);
    await expect(queryController.getPayrollById(SEED_MANAGER_ACTOR, SEED_PAYROLL_ID, {})).rejects.toThrow(PayrollRecordNotFoundException);
  });

  it('generates monthly payrolls and posts balanced double-entry journals', async () => {
    const { commandController, ledgerWriteRepo } = buildHarness();
    const res = mockRes();
    const body = await commandController.generatePayrolls(SEED_MANAGER_ACTOR, { month: '2026-12' }, SEED_IDEMPOTENCY_KEY, undefined, res);
    expect(body.data.payrolls).toHaveLength(1);
    expect(ledgerWriteRepo.postBalancedJournal).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ entryType: 'SALARY_GENERATED', amountMinor: 2500000 }));
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('records salary advance with balanced journal and sets IDEMPOTENCY_HIT header on replay', async () => {
    const { commandController, ledgerWriteRepo } = buildHarness(true);
    const res = mockRes();
    const body = await commandController.giveAdvance(SEED_MANAGER_ACTOR, { staffId: SEED_STAFF_ID, amount: 500000, paymentMode: 'UPI' }, SEED_IDEMPOTENCY_KEY, undefined, res);
    expect(body.data.advanceAmount).toBe(500000);
    expect(ledgerWriteRepo.insertDisbursedAdvance).toHaveBeenCalledTimes(1);
    expect(res.setHeader).toHaveBeenCalledWith('x-cache', 'IDEMPOTENCY_HIT');
  });

  it('blocks overpayment beyond outstanding dues and settles FIFO when valid', async () => {
    const { orchestrator, payrollWriteRepo } = buildHarness();
    await expect(
      orchestrator.payDue(SEED_MANAGER_ACTOR, { staffId: SEED_STAFF_ID, amount: 2000000 }, SEED_IDEMPOTENCY_KEY),
    ).rejects.toThrow(PayrollAmountExceedsDueException);

    const ok = await orchestrator.payDue(SEED_MANAGER_ACTOR, { staffId: SEED_STAFF_ID, amount: 1500000, paymentMode: 'BANK_TRANSFER' }, SEED_IDEMPOTENCY_KEY);
    expect(ok.body.data.paidAmount).toBe(1500000);
    expect(payrollWriteRepo.updatePayroll).toHaveBeenCalledWith(expect.anything(), SEED_GYM_ID, SEED_BRANCH_ID, SEED_PAYROLL_ID, expect.objectContaining({ paidMinor: 2500000, pendingMinor: 0, status: 'PAID' }));
  });

  it('rejects createPayroll when paidAmount > netPayable', async () => {
    const { orchestrator } = buildHarness();
    await expect(
      orchestrator.createPayroll(SEED_MANAGER_ACTOR, { staffId: SEED_STAFF_ID, month: '2026-12', amount: 100000, paidAmount: 200000 }, SEED_IDEMPOTENCY_KEY),
    ).rejects.toThrow(PayrollInvalidAmountException);
  });

  it('reverses ledger journal cleanly when payroll payment decreases (PAID -> PENDING)', async () => {
    const { orchestrator, ledgerWriteRepo } = buildHarness();
    await orchestrator.updatePayrollStatus(SEED_MANAGER_ACTOR, SEED_PAYROLL_ID, { status: 'PENDING' }, SEED_IDEMPOTENCY_KEY);
    expect(ledgerWriteRepo.postBalancedJournal).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ entryType: 'SALARY_PAID', referenceType: 'PAYROLL_REVERSAL', amountMinor: 1000000 }),
    );
  });
});
