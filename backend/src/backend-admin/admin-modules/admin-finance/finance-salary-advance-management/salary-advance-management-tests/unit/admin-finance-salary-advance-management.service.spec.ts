// RESPONSIBILITY: Unit tests for finance-salary-advance-management controller, validators, idempotency replay, outbox events, and error handling.
// FLOW: Jest -> createFinanceSalaryAdvanceHarness() (zero Selenium/E2E/HTTP API testing).

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { SALARY_ADVANCE_EVENTS } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-constants/admin-finance-salary-advance-management.constants';
import {
  assertAdvanceAmountMinor,
  assertAdvanceCurrency,
  parseAdvanceDisbursedAt,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-domain/admin-finance-salary-advance-management.domain';
import { CreateSalaryAdvanceDto } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-dto/admin-finance-salary-advance-management-write.dto';
import {
  SalaryAdvanceInvalidAmountException,
  SalaryAdvanceInvalidCurrencyException,
  SalaryAdvanceInvalidDateException,
  SalaryAdvanceInvalidIdException,
  SalaryAdvanceMutationFailedException,
  SalaryAdvanceStaffNotFoundException,
  SalaryAdvanceUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-exceptions/admin-finance-salary-advance-management.exceptions';
import { SalaryAdvancePaymentMode } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/salary-advance.entity';
import {
  FIXTURE_ADMIN_USER_ID,
  FIXTURE_BRANCH_ID,
  FIXTURE_IDEMPOTENCY_KEY,
  FIXTURE_STAFF_ID,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-tests/fixtures/admin-finance-salary-advance-management-mock-scenarios';
import { createFinanceSalaryAdvanceHarness } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-tests/harness/finance-salary-advance-management.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: FIXTURE_ADMIN_USER_ID,
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-adv-test',
  permVersion: 1,
};

function makeRes(): Response {
  return { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
}

describe('AdminFinanceSalaryAdvanceManagementCommandController & Orchestrator', () => {
  it('validates positive minor-unit bounds, ISO currency, and disbursement date', () => {
    expect(assertAdvanceAmountMinor(150000)).toBe(150000);
    expect(() => assertAdvanceAmountMinor(0)).toThrow(SalaryAdvanceInvalidAmountException);
    expect(() => assertAdvanceAmountMinor(-50)).toThrow(SalaryAdvanceInvalidAmountException);
    expect(() => assertAdvanceAmountMinor(3_000_000_000)).toThrow(SalaryAdvanceInvalidAmountException);
    expect(assertAdvanceCurrency('inr')).toBe('INR');
    expect(() => assertAdvanceCurrency('in')).toThrow(SalaryAdvanceInvalidCurrencyException);
    expect(parseAdvanceDisbursedAt('2026-12-20T10:00:00.000Z').toISOString()).toBe('2026-12-20T10:00:00.000Z');
    expect(() => parseAdvanceDisbursedAt('not-a-date')).toThrow(SalaryAdvanceInvalidDateException);
  });

  it('rejects unauthenticated call with 401', async () => {
    const h = await createFinanceSalaryAdvanceHarness();
    await expect(
      h.commandController.recordAdvance(undefined, { staffId: FIXTURE_STAFF_ID, amount: 1000 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes()),
    ).rejects.toThrow(SalaryAdvanceUnauthenticatedException);
  });

  it('records salary advance atomically emitting FINANCE.ADVANCE.CREATED outbox event, returning data: null, and bumping cache after commit', async () => {
    const h = await createFinanceSalaryAdvanceHarness();
    h.readRepo.findActiveStaffOwner.mockResolvedValueOnce({ id: FIXTURE_STAFF_ID, primary_branch_id: FIXTURE_BRANCH_ID, full_name: 'Priya Singh' });
    const res = makeRes();

    const body = await h.commandController.recordAdvance(
      ACTOR,
      { staffId: FIXTURE_STAFF_ID, amount: 500000, paymentMode: SalaryAdvancePaymentMode.UPI, notes: 'Medical emergency' },
      FIXTURE_IDEMPOTENCY_KEY,
      undefined,
      res,
    );

    expect(body.success).toBe(true);
    expect(body.data).toBeNull();
    expect(res.status).toHaveBeenCalledWith(HttpStatus.CREATED);
    expect(h.writeRepo.insertAdvance).toHaveBeenCalledTimes(1);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);
    expect(h.writeRepo.recordEventAndAudit.mock.calls[0]?.[1]?.eventName).toBe(SALARY_ADVANCE_EVENTS.CREATED);
    expect(h.writeRepo.recordEventAndAudit.mock.calls[0]?.[1]?.eventPayload?.entryType).toBe('ADVANCE_GIVEN');
    expect(h.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('handles bad staffId 400, missing/foreign staff 404, idempotency replay header, and safe 500 on DB failure', async () => {
    const h = await createFinanceSalaryAdvanceHarness();
    await expect(
      h.commandController.recordAdvance(ACTOR, { staffId: 's1', amount: 1000 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes()),
    ).rejects.toThrow(SalaryAdvanceInvalidIdException);

    h.readRepo.findActiveStaffOwner.mockResolvedValueOnce(null);
    await expect(
      h.commandController.recordAdvance(ACTOR, { staffId: FIXTURE_STAFF_ID, amount: 1000 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes()),
    ).rejects.toThrow(SalaryAdvanceStaffNotFoundException);

    h.idempotency.executeOnce.mockResolvedValueOnce({ replayed: true, statusCode: HttpStatus.CREATED, body: { success: true, message: 'replay', data: null, requestId: 'r1' } });
    const replayRes = makeRes();
    await h.commandController.recordAdvance(ACTOR, { staffId: FIXTURE_STAFF_ID, amount: 1000 }, FIXTURE_IDEMPOTENCY_KEY, undefined, replayRes);
    expect(replayRes.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, 'IDEMPOTENCY_HIT');

    h.readRepo.findActiveStaffOwner.mockResolvedValueOnce({ id: FIXTURE_STAFF_ID, primary_branch_id: FIXTURE_BRANCH_ID, full_name: 'P' });
    h.writeRepo.insertAdvance.mockRejectedValueOnce(new Error('PG secret'));
    await expect(
      h.commandController.recordAdvance(ACTOR, { staffId: FIXTURE_STAFF_ID, amount: 1000 }, FIXTURE_IDEMPOTENCY_KEY, undefined, makeRes()),
    ).rejects.toThrow(SalaryAdvanceMutationFailedException);
  });

  it('validates CreateSalaryAdvanceDto enum casing and forbids unknown fields', async () => {
    const valid = plainToInstance(CreateSalaryAdvanceDto, {
      staffId: FIXTURE_STAFF_ID,
      amount: 500000,
      currency: 'INR',
      paymentMode: SalaryAdvancePaymentMode.BANK_TRANSFER,
      notes: 'Emergency advance',
    });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalid = plainToInstance(CreateSalaryAdvanceDto, {
      staffId: 'not-a-uuid',
      amount: 0,
      currency: 'in',
      paymentMode: 'Bank Transfer',
    });
    const errors = await validate(invalid);
    expect(errors.map((e) => e.property)).toEqual(expect.arrayContaining(['staffId', 'amount', 'currency', 'paymentMode']));

    const extra = plainToInstance(CreateSalaryAdvanceDto, {
      staffId: FIXTURE_STAFF_ID,
      amount: 500000,
      status: 'DISBURSED',
    });
    expect((await validate(extra, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);
  });
});
