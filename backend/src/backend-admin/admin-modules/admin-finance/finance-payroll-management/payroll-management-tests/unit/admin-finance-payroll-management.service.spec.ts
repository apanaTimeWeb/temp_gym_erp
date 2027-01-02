// RESPONSIBILITY: Unit tests for finance-payroll-management query/command controllers, balance math, monotonic paid guard, outbox events, and error handling.
// FLOW: Jest -> createFinancePayrollHarness() (zero Selenium/E2E/HTTP API testing).

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import {
  PAYROLL_EVENTS,
  PayrollStatusFilter,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';
import {
  assertPayrollCurrency,
  computePayrollAmounts,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-domain/admin-finance-payroll-management.domain';
import { AdminPayrollsListQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-dto/admin-finance-payroll-management-query.dto';
import {
  CreatePayrollDto,
  UpdatePayrollDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-dto/admin-finance-payroll-management-write.dto';
import {
  PayrollBranchNotFoundException,
  PayrollDuplicateRunException,
  PayrollInvalidAmountException,
  PayrollInvalidCurrencyException,
  PayrollInvalidIdException,
  PayrollInvalidMonthException,
  PayrollQueryFailedException,
  PayrollRecordNotFoundException,
  PayrollReversalRequiredException,
  PayrollStaffMismatchException,
  PayrollStaffNotFoundException,
  PayrollUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-exceptions/admin-finance-payroll-management.exceptions';
import { mapPayrollsToRag } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-mappers/admin-finance-payroll-management-rag.mapper';
import {
  PayrollPaymentMode,
  PayrollStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/payroll.entity';
import { AdminFinancePayrollManagementCalculationService } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-services/admin-finance-payroll-management-calculation.service';
import {
  FIXTURE_ADMIN_USER_ID,
  FIXTURE_BRANCH_ID,
  FIXTURE_IDEMPOTENCY_KEY,
  FIXTURE_PAYROLL_ID,
  FIXTURE_STAFF_ID,
  MOCK_RAW_PAYROLL_ROW,
  PAYROLL_MOCK_SCENARIOS,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-tests/fixtures/admin-finance-payroll-management-mock-scenarios';
import { createFinancePayrollHarness } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-tests/harness/finance-payroll-management.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: FIXTURE_ADMIN_USER_ID,
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-payroll-test',
  permVersion: 1,
};

function makeRes(): Response {
  return { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
}

describe('AdminFinancePayrollManagement Controllers & Services', () => {
  it('enforces exact balance math, ISO currency, and monotonic paid guard', () => {
    expect(assertPayrollCurrency('inr')).toBe('INR');
    expect(() => assertPayrollCurrency('IN')).toThrow(PayrollInvalidCurrencyException);
    expect(computePayrollAmounts(500000, 0, 0)).toEqual({ totalMinor: 500000, paidMinor: 0, pendingMinor: 500000, status: PayrollStatus.PENDING, paidDeltaMinor: 0 });
    expect(computePayrollAmounts(500000, 200000, 0)).toEqual({ totalMinor: 500000, paidMinor: 200000, pendingMinor: 300000, status: PayrollStatus.PARTIAL, paidDeltaMinor: 200000 });
    expect(computePayrollAmounts(500000, 500000, 200000)).toEqual({ totalMinor: 500000, paidMinor: 500000, pendingMinor: 0, status: PayrollStatus.PAID, paidDeltaMinor: 300000 });
    expect(() => computePayrollAmounts(100, 101, 0)).toThrow(PayrollInvalidAmountException);
    expect(() => computePayrollAmounts(500, 100, 200)).toThrow(PayrollReversalRequiredException);
  });

  it('rejects unauthenticated requests with 401 on all 3 routes', async () => {
    const h = await createFinancePayrollHarness();
    await expect(h.queryController.fetchPayrolls(undefined, {})).rejects.toThrow(PayrollUnauthenticatedException);
    await expect(h.commandController.createPayroll(undefined, { staffId: FIXTURE_STAFF_ID, month: '2026-12', amount: 100 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(PayrollUnauthenticatedException);
    await expect(h.commandController.updatePayroll(undefined, FIXTURE_PAYROLL_ID, { paidAmount: 50 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(PayrollUnauthenticatedException);
  });

  it('creates payroll atomically emitting CREATED + PAID outbox events and bumping cache version after commit', async () => {
    const h = await createFinancePayrollHarness();
    h.readRepo.findActiveStaffOwner.mockResolvedValue({ id: FIXTURE_STAFF_ID, primary_branch_id: FIXTURE_BRANCH_ID, full_name: 'Rahul', role_code: 'MANAGER' });
    h.readRepo.findById.mockResolvedValue(MOCK_RAW_PAYROLL_ROW);
    const res = makeRes();

    const body = await h.commandController.createPayroll(
      ACTOR,
      { staffId: FIXTURE_STAFF_ID, month: '2026-12', amount: 5000000, paidAmount: 3000000, paymentMode: PayrollPaymentMode.BANK_TRANSFER },
      FIXTURE_IDEMPOTENCY_KEY,
      undefined,
      res,
    );

    expect(body.data.pendingMinor).toBe(2000000);
    expect(res.status).toHaveBeenCalledWith(HttpStatus.CREATED);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(2);
    expect(h.writeRepo.recordEventAndAudit.mock.calls[0]?.[1]?.eventName).toBe(PAYROLL_EVENTS.CREATED);
    expect(h.writeRepo.recordEventAndAudit.mock.calls[1]?.[1]?.eventName).toBe(PAYROLL_EVENTS.PAID);
    expect(h.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('handles update locks, staff mismatch 400, missing 404, reversal 409, duplicate 409, and replay header', async () => {
    const h = await createFinancePayrollHarness();
    await expect(h.commandController.createPayroll(ACTOR, { staffId: 's1', month: '2026-12', amount: 100 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(PayrollInvalidIdException);
    await expect(h.commandController.createPayroll(ACTOR, { staffId: FIXTURE_STAFF_ID, month: '0000-13', amount: 100 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(PayrollInvalidMonthException);
    h.readRepo.findActiveStaffOwner.mockResolvedValueOnce(null);
    await expect(h.commandController.createPayroll(ACTOR, { staffId: FIXTURE_STAFF_ID, month: '2026-12', amount: 100 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(PayrollStaffNotFoundException);

    h.readRepo.findActiveStaffOwner.mockResolvedValueOnce({ id: FIXTURE_STAFF_ID, primary_branch_id: FIXTURE_BRANCH_ID, full_name: 'R', role_code: 'M' });
    h.writeRepo.insertPayroll.mockRejectedValueOnce({ code: '23505' });
    await expect(h.commandController.createPayroll(ACTOR, { staffId: FIXTURE_STAFF_ID, month: '2026-12', amount: 100 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(PayrollDuplicateRunException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(null);
    await expect(h.commandController.updatePayroll(ACTOR, FIXTURE_PAYROLL_ID, { paidAmount: 50 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(PayrollRecordNotFoundException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce({ id: FIXTURE_PAYROLL_ID, staffId: FIXTURE_STAFF_ID, branchId: FIXTURE_BRANCH_ID, periodMonth: '2026-12', totalMinor: 500, paidMinor: 200, pendingMinor: 300, currency: 'INR', status: PayrollStatus.PARTIAL, paidAt: new Date(), paymentMode: null, notes: null, referenceCode: null });
    await expect(h.commandController.updatePayroll(ACTOR, FIXTURE_PAYROLL_ID, { staffId: '22222222-2222-4222-8222-222222222299' }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(PayrollStaffMismatchException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce({ id: FIXTURE_PAYROLL_ID, staffId: FIXTURE_STAFF_ID, branchId: FIXTURE_BRANCH_ID, periodMonth: '2026-12', totalMinor: 500, paidMinor: 200, pendingMinor: 300, currency: 'INR', status: PayrollStatus.PARTIAL, paidAt: new Date(), paymentMode: null, notes: null, referenceCode: null });
    await expect(h.commandController.updatePayroll(ACTOR, FIXTURE_PAYROLL_ID, { paidAmount: 100 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes())).rejects.toThrow(PayrollReversalRequiredException);

    h.idempotency.executeOnce.mockResolvedValueOnce({ replayed: true, statusCode: HttpStatus.OK, body: { success: true, message: 'replay', data: MOCK_RAW_PAYROLL_ROW, requestId: 'r1' } });
    const replayRes = makeRes();
    await h.commandController.updatePayroll(ACTOR, FIXTURE_PAYROLL_ID, { paidAmount: 250 }, FIXTURE_IDEMPOTENCY_KEY, undefined, replayRes);
    expect(replayRes.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, 'IDEMPOTENCY_HIT');
  });

  it('hashes search query, validates branch 404, maps DB error to 500, and formats RAG', async () => {
    const h = await createFinancePayrollHarness();
    h.readRepo.findPaginated.mockResolvedValueOnce({ rows: [MOCK_RAW_PAYROLL_ROW], total: 1 });
    const list = await h.queryController.fetchPayrolls(ACTOR, { search: 'Rahul', status: PayrollStatusFilter.PARTIAL, month: '2026-12', branchId: 'all' });
    expect(list.data.total).toBe(1);
    const cacheKey = h.redisCache.buildKey.mock.calls[1]?.[2] as string;
    expect(cacheKey).not.toContain('Rahul');

    h.readRepo.existsActiveBranch.mockResolvedValueOnce(false);
    await expect(h.queryController.fetchPayrolls(ACTOR, { branchId: FIXTURE_BRANCH_ID })).rejects.toThrow(PayrollBranchNotFoundException);

    h.readRepo.findPaginated.mockRejectedValueOnce(new Error('PG secret'));
    await expect(h.queryController.fetchPayrolls(ACTOR, {})).rejects.toThrow(PayrollQueryFailedException);

    expect(mapPayrollsToRag(PAYROLL_MOCK_SCENARIOS.ACTIVE.data)).toContain('Rahul Sharma');
    expect(mapPayrollsToRag(PAYROLL_MOCK_SCENARIOS.EMPTY.data)).toContain('No matching payroll runs found.');
  });

  it('validates query and write DTOs with class-validator and forbids non-whitelisted fields', async () => {
    const validQuery = plainToInstance(AdminPayrollsListQueryDto, {
      page: '2',
      limit: '25',
      month: '2026-12',
      status: PayrollStatusFilter.PARTIAL,
      sortKey: 'amount',
      sortDir: 'asc',
    });
    expect(await validate(validQuery, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalidQuery = plainToInstance(AdminPayrollsListQueryDto, {
      page: '0',
      limit: '500',
      sortKey: 'password',
      status: 'INVALID',
    });
    const qErrors = await validate(invalidQuery);
    expect(qErrors.map((e) => e.property)).toEqual(expect.arrayContaining(['page', 'limit', 'sortKey', 'status']));

    const validCreate = plainToInstance(CreatePayrollDto, {
      staffId: FIXTURE_STAFF_ID,
      month: '2026-12',
      amount: 500000,
      paidAmount: 100000,
      currency: 'INR',
      paymentMode: PayrollPaymentMode.BANK_TRANSFER,
    });
    expect(await validate(validCreate, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalidCreate = plainToInstance(CreatePayrollDto, {
      staffId: 'not-a-uuid',
      month: '2026-13',
      amount: -10,
      currency: 'in',
    });
    const cErrors = await validate(invalidCreate);
    expect(cErrors.map((e) => e.property)).toEqual(expect.arrayContaining(['staffId', 'month', 'amount', 'currency']));

    const extraCreate = plainToInstance(CreatePayrollDto, {
      staffId: FIXTURE_STAFF_ID,
      month: '2026-12',
      amount: 500000,
      pendingAmount: 500000,
      status: PayrollStatus.PENDING,
    });
    expect((await validate(extraCreate, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);

    const validUpdate = plainToInstance(UpdatePayrollDto, {
      paidAmount: 300000,
      paymentMode: PayrollPaymentMode.UPI,
    });
    expect(await validate(validUpdate, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const extraUpdate = plainToInstance(UpdatePayrollDto, {
      id: FIXTURE_PAYROLL_ID,
      paidAmount: 300000,
    });
    expect((await validate(extraUpdate, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);
  });

  it('reverses paid payroll (partial/full) with balanced SALARY_REVERSED journal and rejects invalid reversals', async () => {
    const h = await createFinancePayrollHarness();
    h.writeRepo.lockActiveById.mockResolvedValueOnce({
      id: FIXTURE_PAYROLL_ID, staffId: FIXTURE_STAFF_ID, branchId: FIXTURE_BRANCH_ID, periodMonth: '2026-12',
      totalMinor: 1000000, paidMinor: 1000000, pendingMinor: 0, currency: 'INR',
      status: PayrollStatus.PAID, paidAt: new Date(), paymentMode: PayrollPaymentMode.BANK_TRANSFER, notes: null, referenceCode: null,
    });
    h.readRepo.findById.mockResolvedValueOnce({ ...MOCK_RAW_PAYROLL_ROW, total_minor: 1000000, paid_minor: 600000, pending_minor: 400000, status: PayrollStatus.PARTIAL });

    const reversed = await h.commandController.reversePayroll(
      ACTOR,
      FIXTURE_PAYROLL_ID,
      { reason: 'Overpayment adjustment', amountMinor: 400000 },
      FIXTURE_IDEMPOTENCY_KEY,
      undefined,
      makeRes(),
    );
    expect(reversed.data.paidMinor).toBe(600000);
    expect(reversed.data.status).toBe(PayrollStatus.PARTIAL);
    expect(h.writeRepo.postBalancedJournal).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ entryType: 'SALARY_REVERSED', amountMinor: 400000, debitCode: 'CASH_BANK', creditCode: 'STAFF_PAYABLE' }),
    );
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ eventName: PAYROLL_EVENTS.REVERSED }),
    );

    h.writeRepo.lockActiveById.mockResolvedValueOnce({
      id: FIXTURE_PAYROLL_ID, staffId: FIXTURE_STAFF_ID, branchId: FIXTURE_BRANCH_ID, periodMonth: '2026-12',
      totalMinor: 1000000, paidMinor: 0, pendingMinor: 1000000, currency: 'INR',
      status: PayrollStatus.PENDING, paidAt: null, paymentMode: null, notes: null, referenceCode: null,
    });
    await expect(
      h.commandController.reversePayroll(ACTOR, FIXTURE_PAYROLL_ID, { reason: 'Nothing paid' }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes()),
    ).rejects.toThrow();
  });

  it('computes per-month PT commission from coaching_sessions and selects FIFO full-advance recovery', async () => {
    const seenSql: string[] = [];
    const manager = {
      query: jest.fn(async (sql: string) => {
        seenSql.push(sql);
        if (sql.includes('FROM "staff"')) return [{ salary_minor: 500000, currency: 'INR' }];
        if (sql.includes('FROM "trainer_leave_requests"')) return [];
        if (sql.includes('FROM "salary_advances"')) {
          return [
            { id: 'adv-1', amount_minor: 200000 },
            { id: 'adv-2', amount_minor: 400000 },
          ];
        }
        if (sql.includes('FROM "coaching_sessions"')) {
          return [{ session_count: 2, total_sessions: 10, price_minor: 1000000 }];
        }
        return [];
      }),
    };
    const calc = new AdminFinancePayrollManagementCalculationService({
      getCurrentTenantDataSource: async () => manager,
    } as never);
    const breakdown = await calc.calculateBreakdown(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      FIXTURE_STAFF_ID,
      '2026-12',
      1000,
      manager as never,
    );
    expect(seenSql.some((s) => s.includes('FROM "coaching_sessions"') && s.includes("'COMPLETED'"))).toBe(true);
    expect(breakdown.advanceDeductionMinor).toBe(200000);
    expect(breakdown.openAdvances).toEqual([
      { id: 'adv-1', amountMinor: 200000 },
      { id: 'adv-2', amountMinor: 400000 },
    ]);
    expect(breakdown.completedPtSessions).toBe(2);
    expect(breakdown.completedPtValueMinor).toBe(200000);
    expect(breakdown.ptCommissionMinor).toBe(20000);
    expect(breakdown.netPayableMinor).toBe(320000);
  });
});
