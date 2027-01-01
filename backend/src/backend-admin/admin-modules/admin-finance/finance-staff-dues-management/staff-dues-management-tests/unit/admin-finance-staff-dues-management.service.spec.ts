// RESPONSIBILITY: Unit tests for finance-staff-dues-management controller, FIFO allocator, overpayment guard, idempotency replay, outbox event, and error handling.
// FLOW: Jest -> createFinanceStaffDuesHarness() (zero Selenium/E2E/HTTP API testing).

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { STAFF_DUES_EVENTS } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-constants/admin-finance-staff-dues-management.constants';
import {
  assertDueCurrency,
  assertDuePaymentAmount,
  parseDuePaymentDate,
  planFifoDueSettlement,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-domain/admin-finance-staff-dues-management.domain';
import { PayStaffDueDto } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-dto/admin-finance-staff-dues-management-write.dto';
import {
  StaffDuesExceedsBalanceException,
  StaffDuesInvalidAmountException,
  StaffDuesInvalidCurrencyException,
  StaffDuesInvalidDateException,
  StaffDuesInvalidIdException,
  StaffDuesMutationFailedException,
  StaffDuesStaffNotFoundException,
  StaffDuesUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-exceptions/admin-finance-staff-dues-management.exceptions';
import {
  StaffDuePaymentMode,
  StaffDueStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/staff-due.entity';
import {
  FIXTURE_ADMIN_USER_ID,
  FIXTURE_BRANCH_ID,
  FIXTURE_DUE_ID_1,
  FIXTURE_DUE_ID_2,
  FIXTURE_IDEMPOTENCY_KEY,
  FIXTURE_STAFF_ID,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-tests/fixtures/admin-finance-staff-dues-management-mock-scenarios';
import { createFinanceStaffDuesHarness } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-tests/harness/finance-staff-dues-management.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: FIXTURE_ADMIN_USER_ID,
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-due-test',
  permVersion: 1,
};

function makeRes(): Response {
  return { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
}

describe('AdminFinanceStaffDuesManagementCommandController & Orchestrator', () => {
  it('validates positive minor-unit bounds, ISO currency, date, and FIFO allocations with overpayment rejection', () => {
    expect(assertDuePaymentAmount(150000)).toBe(150000);
    expect(() => assertDuePaymentAmount(0)).toThrow(StaffDuesInvalidAmountException);
    expect(() => assertDuePaymentAmount(-1)).toThrow(StaffDuesInvalidAmountException);
    expect(() => assertDuePaymentAmount(3_000_000_000)).toThrow(StaffDuesInvalidAmountException);
    expect(assertDueCurrency('inr')).toBe('INR');
    expect(() => assertDueCurrency('in')).toThrow(StaffDuesInvalidCurrencyException);
    expect(parseDuePaymentDate('2026-12-20T10:00:00.000Z').toISOString()).toBe('2026-12-20T10:00:00.000Z');
    expect(() => parseDuePaymentDate('invalid-date')).toThrow(StaffDuesInvalidDateException);

    const rows = [
      { id: FIXTURE_DUE_ID_1, branchId: FIXTURE_BRANCH_ID, dueMinor: 50000, settledMinor: 20000 },
      { id: FIXTURE_DUE_ID_2, branchId: FIXTURE_BRANCH_ID, dueMinor: 40000, settledMinor: 0 },
    ];
    const plan = planFifoDueSettlement(rows, 50000);
    expect(plan.totalDueRemainingBefore).toBe(70000);
    expect(plan.totalDueRemainingAfter).toBe(20000);
    expect(plan.allocations).toEqual([
      { dueId: FIXTURE_DUE_ID_1, branchId: FIXTURE_BRANCH_ID, appliedMinor: 30000, newSettledMinor: 50000, newStatus: StaffDueStatus.SETTLED },
      { dueId: FIXTURE_DUE_ID_2, branchId: FIXTURE_BRANCH_ID, appliedMinor: 20000, newSettledMinor: 20000, newStatus: StaffDueStatus.PARTIAL },
    ]);
    expect(() => planFifoDueSettlement(rows, 70001)).toThrow(StaffDuesExceedsBalanceException);
    expect(() => planFifoDueSettlement([], 1)).toThrow(StaffDuesExceedsBalanceException);
  });

  it('rejects unauthenticated call with 401', async () => {
    const h = await createFinanceStaffDuesHarness();
    await expect(
      h.commandController.payDue(undefined, { staffId: FIXTURE_STAFF_ID, amount: 1000 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes()),
    ).rejects.toThrow(StaffDuesUnauthenticatedException);
  });

  it('settles dues FIFO atomically emitting FINANCE.STAFF_DUE.PAID outbox event, returning 200 data: null, and bumping cache after commit', async () => {
    const h = await createFinanceStaffDuesHarness();
    h.readRepo.findActiveStaffOwner.mockResolvedValueOnce({ id: FIXTURE_STAFF_ID, primary_branch_id: FIXTURE_BRANCH_ID, full_name: 'Priya Singh' });
    h.writeRepo.lockOpenDuesForStaff.mockResolvedValueOnce([
      { id: FIXTURE_DUE_ID_1, branchId: FIXTURE_BRANCH_ID, dueMinor: 50000, settledMinor: 20000 },
      { id: FIXTURE_DUE_ID_2, branchId: FIXTURE_BRANCH_ID, dueMinor: 40000, settledMinor: 0 },
    ]);
    const res = makeRes();

    const body = await h.commandController.payDue(
      ACTOR,
      { staffId: FIXTURE_STAFF_ID, amount: 50000, paymentMode: StaffDuePaymentMode.UPI, notes: 'Partial settlement' },
      FIXTURE_IDEMPOTENCY_KEY,
      undefined,
      res,
    );

    expect(body.success).toBe(true);
    expect(body.data).toBeNull();
    expect(res.status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(h.writeRepo.applyDueAllocations).toHaveBeenCalledTimes(1);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);
    expect(h.writeRepo.recordEventAndAudit.mock.calls[0]?.[1]?.eventName).toBe(STAFF_DUES_EVENTS.PAID);
    expect(h.writeRepo.recordEventAndAudit.mock.calls[0]?.[1]?.eventPayload?.entryType).toBe('DUE_PAID');
    expect(h.writeRepo.recordEventAndAudit.mock.calls[0]?.[1]?.newValue?.remainingDueMinor).toBe(20000);
    expect(h.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('handles bad staffId 400, missing staff 404, overpayment 400, idempotency replay header, and safe 500 on DB failure', async () => {
    const h = await createFinanceStaffDuesHarness();
    await expect(
      h.commandController.payDue(ACTOR, { staffId: 's1', amount: 1000 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes()),
    ).rejects.toThrow(StaffDuesInvalidIdException);

    h.readRepo.findActiveStaffOwner.mockResolvedValueOnce(null);
    await expect(
      h.commandController.payDue(ACTOR, { staffId: FIXTURE_STAFF_ID, amount: 1000 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes()),
    ).rejects.toThrow(StaffDuesStaffNotFoundException);

    h.readRepo.findActiveStaffOwner.mockResolvedValueOnce({ id: FIXTURE_STAFF_ID, primary_branch_id: FIXTURE_BRANCH_ID, full_name: 'P' });
    h.writeRepo.lockOpenDuesForStaff.mockResolvedValueOnce([
      { id: FIXTURE_DUE_ID_1, branchId: FIXTURE_BRANCH_ID, dueMinor: 500, settledMinor: 300 },
    ]);
    await expect(
      h.commandController.payDue(ACTOR, { staffId: FIXTURE_STAFF_ID, amount: 250 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes()),
    ).rejects.toThrow(StaffDuesExceedsBalanceException);

    h.idempotency.executeOnce.mockResolvedValueOnce({ replayed: true, statusCode: HttpStatus.OK, body: { success: true, message: 'replay', data: null, requestId: 'r1' } });
    const replayRes = makeRes();
    await h.commandController.payDue(ACTOR, { staffId: FIXTURE_STAFF_ID, amount: 100 }, FIXTURE_IDEMPOTENCY_KEY, undefined, replayRes);
    expect(replayRes.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, 'IDEMPOTENCY_HIT');

    h.readRepo.findActiveStaffOwner.mockResolvedValueOnce({ id: FIXTURE_STAFF_ID, primary_branch_id: FIXTURE_BRANCH_ID, full_name: 'P' });
    h.writeRepo.lockOpenDuesForStaff.mockRejectedValueOnce(new Error('PG secret'));
    await expect(
      h.commandController.payDue(ACTOR, { staffId: FIXTURE_STAFF_ID, amount: 100 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes()),
    ).rejects.toThrow(StaffDuesMutationFailedException);
  });

  it('validates PayStaffDueDto enum casing and forbids unknown fields', async () => {
    const valid = plainToInstance(PayStaffDueDto, {
      staffId: FIXTURE_STAFF_ID,
      amount: 50000,
      currency: 'INR',
      paymentMode: StaffDuePaymentMode.BANK_TRANSFER,
      notes: 'Partial settlement',
    });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalid = plainToInstance(PayStaffDueDto, {
      staffId: 'not-a-uuid',
      amount: 0,
      currency: 'in',
      paymentMode: 'Bank Transfer',
    });
    const errors = await validate(invalid);
    expect(errors.map((e) => e.property)).toEqual(expect.arrayContaining(['staffId', 'amount', 'currency', 'paymentMode']));

    const extra = plainToInstance(PayStaffDueDto, {
      staffId: FIXTURE_STAFF_ID,
      amount: 50000,
      status: 'SETTLED',
    });
    expect((await validate(extra, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);
  });
});
