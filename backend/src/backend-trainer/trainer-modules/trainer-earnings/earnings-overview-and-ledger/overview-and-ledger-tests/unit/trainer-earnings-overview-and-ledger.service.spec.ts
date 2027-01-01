// RESPONSIBILITY: Unit tests for earnings overview, ISSUE-033 pagination, minor-unit advance request (anti-100x), duplicate pending 409, and outbox redaction (Rules 32, 109).
// FLOW: Jest -> mocked ReadRepo/WriteRepo/UoW/Idempotency -> real QueryService & OrchestratorService.

import { HttpStatus, InternalServerErrorException } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  TrainerEarningsInvalidAmountException,
  TrainerEarningsInvalidDateRangeException,
  TrainerEarningsInvalidReasonException,
  TrainerEarningsPendingAdvanceExistsException,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-exceptions/trainer-earnings-overview-and-ledger.exceptions';
import { TrainerEarningsReadRepository } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-repositories/trainer-earnings-overview-and-ledger-read.repository';
import { TrainerEarningsWriteRepository } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-repositories/trainer-earnings-overview-and-ledger-write.repository';
import { TrainerEarningsOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-services/trainer-earnings-overview-and-ledger-orchestrator.service';
import { TrainerEarningsQueryService } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-services/trainer-earnings-overview-and-ledger-query.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '11111111-1111-4111-8111-111111111112';
const STAFF_ID = '22222222-2222-4222-8222-222222222201';
const ADVANCE_ID = '88888888-8888-4888-8888-888888888801';
const ACTOR: AuthenticatedActor = { userId: '99999999-9999-4999-8999-999999999901', role: UserRole.TRAINER, deviceSessionId: 'dev-1', permVersion: 1 };

function makeDeps(): {
  readRepo: jest.Mocked<TrainerEarningsReadRepository>;
  writeRepo: jest.Mocked<TrainerEarningsWriteRepository>;
  queryService: TrainerEarningsQueryService;
  orchestrator: TrainerEarningsOrchestratorService;
} {
  const tenantContext = { getGymId: () => GYM_ID, getTenantScope: () => ({ gymId: GYM_ID, branchId: BRANCH_ID }), getRequestId: () => 'req-1' };
  const manager = {};
  const tenantDbManager = { getCurrentTenantDataSource: jest.fn().mockResolvedValue({ manager }) };
  const unitOfWork = { execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown }) => Promise<unknown>) => work({ manager })) };
  const idempotency = { executeOnce: jest.fn(async (_in: unknown, handler: () => Promise<{ statusCode: number; body: unknown }>) => ({ ...(await handler()), replayed: false })) };
  const readRepo = {
    findTrainerStaffByUserId: jest.fn().mockResolvedValue({ id: STAFF_ID, primary_branch_id: BRANCH_ID, currency: 'INR', has_bank_account: true }),
    findEarningsKpis: jest.fn().mockResolvedValue({ total_earnings_minor: '4500000', pending_payouts_minor: '1500000', currency: 'INR' }),
    countCompletedSessions: jest.fn().mockResolvedValue(42),
    findPendingPayrolls: jest.fn().mockResolvedValue([{ id: 'p1', period_month: '2026-12', pending_minor: '1500000', currency: 'INR', status: 'PENDING' }]),
    findHistoryPage: jest.fn().mockResolvedValue({
      rows: [{ id: 'p2', period_month: '2026-11', total_minor: '4500000', paid_minor: '4500000', pending_minor: '0', currency: 'INR', status: 'PAID', paid_at: '2026-11-30T10:00:00.000Z', reference_code: 'PAY-11', created_at: '2026-11-01T00:00:00.000Z' }],
      total: 1,
    }),
    hasPendingAdvanceRequest: jest.fn().mockResolvedValue(false),
  } as unknown as jest.Mocked<TrainerEarningsReadRepository>;
  const writeRepo = {
    lockTrainerStaffRow: jest.fn().mockResolvedValue(undefined),
    insertPendingAdvance: jest.fn().mockResolvedValue(ADVANCE_ID),
    recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<TrainerEarningsWriteRepository>;
  return {
    readRepo,
    writeRepo,
    queryService: new TrainerEarningsQueryService(tenantContext as never, readRepo),
    orchestrator: new TrainerEarningsOrchestratorService(tenantDbManager as never, tenantContext as never, unitOfWork as never, idempotency as never, readRepo, writeRepo),
  };
}

describe('TrainerEarnings Services', () => {
  it('returns integer minor units, ISSUE-033 pagination fields, and canonical meta', async () => {
    const { queryService } = makeDeps();
    const res = await queryService.getEarningsData(ACTOR, { page: 1, limit: 10, format: 'json' });
    expect(res.data.kpis).toEqual({
      totalEarnings: 4_500_000,
      currency: 'INR',
      pendingPayouts: 1_500_000,
      sessionsCompleted: 42,
      commissionRate: 0,
      taxDeduction: 0,
      bankAccount: 'On File',
    });
    expect(res.data.historyTotal).toBe(1);
    expect(res.data.historyPage).toBe(1);
    expect(res.data.historyLimit).toBe(10);
    expect(res.data.totalPages).toBe(1);
    expect(res.data.history[0]?.netPayout).toBe(4_500_000);
    expect(res.meta.total).toBe(1);
  });

  it('returns unwrapped KPIs and pending payouts slices matching ResponseInterceptor contract', async () => {
    const { queryService } = makeDeps();
    const kpis = await queryService.getKpis(ACTOR);
    expect(kpis.totalEarnings).toBe(4_500_000);
    expect(kpis.currency).toBe('INR');

    const pending = await queryService.getPending(ACTOR);
    expect(Array.isArray(pending)).toBe(true);
    expect(pending).toHaveLength(1);
  });

  it('rejects reversed date filter window cleanly (400)', async () => {
    const { queryService } = makeDeps();
    await expect(queryService.getEarningsData(ACTOR, { page: 1, limit: 10, format: 'json', startDate: '2026-12-31', endDate: '2026-01-01' })).rejects.toThrow(TrainerEarningsInvalidDateRangeException);
  });

  it('stores exact minor-unit advance amount (anti-100x), redacts raw reason from outbox/audit, and blocks duplicate pending (409)', async () => {
    const { orchestrator, readRepo, writeRepo } = makeDeps();
    const res = await orchestrator.requestAdvance(ACTOR, { amount: 300_000, reason: '<b>Medical</b> emergency', needByDate: '2026-12-30' }, 'idem-1');
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(writeRepo.lockTrainerStaffRow).toHaveBeenCalledTimes(1);
    expect(res.body.data).toBeNull();
    expect(writeRepo.insertPendingAdvance).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ amountMinor: 300_000, currency: 'INR', reason: 'Medical emergency', notes: 'Need by: 2026-12-30' }));
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ payload: expect.not.objectContaining({ reason: expect.anything() }) }));

    await expect(orchestrator.requestAdvance(ACTOR, { amount: 500, reason: 'Too small', needByDate: '2026-12-30' }, 'idem-2')).rejects.toThrow(TrainerEarningsInvalidAmountException);
    await expect(orchestrator.requestAdvance(ACTOR, { amount: 300_000, reason: '<b></b>', needByDate: '2026-12-30' }, 'idem-3')).rejects.toThrow(TrainerEarningsInvalidReasonException);
    readRepo.hasPendingAdvanceRequest.mockResolvedValueOnce(true);
    await expect(orchestrator.requestAdvance(ACTOR, { amount: 300_000, reason: 'Second request', needByDate: '2026-12-30' }, 'idem-4')).rejects.toThrow(TrainerEarningsPendingAdvanceExistsException);
  });

  it('normalizes RETURNING rows via extractReturningRows and throws InternalServerErrorException when empty', async () => {
    const repo = new TrainerEarningsWriteRepository();
    const input = {
      gymId: GYM_ID,
      branchId: BRANCH_ID,
      staffId: STAFF_ID,
      amountMinor: 100_000,
      currency: 'INR',
      reason: 'Medical',
      notes: 'Need by: 2026-12-30',
      recordedByUserId: ACTOR.userId,
    };

    const flatManager = { query: jest.fn().mockResolvedValue([{ id: ADVANCE_ID }]) };
    await expect(repo.insertPendingAdvance(flatManager as never, input)).resolves.toBe(ADVANCE_ID);

    const tupleManager = { query: jest.fn().mockResolvedValue([[{ id: ADVANCE_ID }], 1]) };
    await expect(repo.insertPendingAdvance(tupleManager as never, input)).resolves.toBe(ADVANCE_ID);

    const emptyManager = { query: jest.fn().mockResolvedValue([]) };
    await expect(repo.insertPendingAdvance(emptyManager as never, input)).rejects.toThrow(InternalServerErrorException);
  });
});
