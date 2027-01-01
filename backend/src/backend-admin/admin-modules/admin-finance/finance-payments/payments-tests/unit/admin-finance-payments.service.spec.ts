// RESPONSIBILITY: Unit tests for finance-payments service, masking, SHA-256 cache keys, DUE filter, and error handling.
// FLOW: Jest -> createFinancePaymentsHarness() -> controller/service/domain assertions.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import {
  PaymentMethodFilter,
  PAYMENTS_LIMITS,
  PaymentStatusFilter,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants';
import {
  bpsToPercent,
  maskPaymentEmail,
  maskPaymentPhone,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain';
import {
  AdminMemberPaymentsQueryDto,
  AdminPaymentsListQueryDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-dto/admin-finance-payments-query.dto';
import {
  PaymentsBranchNotFoundException,
  PaymentsInvalidIdException,
  PaymentsMemberNotFoundException,
  PaymentsQueryFailedException,
  PaymentsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions';
import { mapPaymentsToRag } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments-rag.mapper';
import {
  FIXTURE_BRANCH_ID,
  FIXTURE_JOURNAL_ID,
  FIXTURE_MEMBER_ID,
  MOCK_RAW_PAYMENT_ROW,
  MOCK_RAW_REFUNDED_PAYMENT_ROW,
  PAYMENTS_MOCK_SCENARIOS,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/fixtures/admin-finance-payments-mock-scenarios';
import { createFinancePaymentsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/harness/finance-payments.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999999',
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-payments-test',
  permVersion: 1,
};

describe('AdminFinancePaymentsQueryService & Controller', () => {
  it('masks member email/phone and converts tax BPS cleanly', () => {
    expect(maskPaymentEmail('rohit.mehta@example.com')).toBe('r***@example.com');
    expect(maskPaymentEmail('invalid')).toBe('••••');
    expect(maskPaymentEmail(null)).toBeNull();
    expect(maskPaymentPhone('+919876543210')).toBe('••••••3210');
    expect(maskPaymentPhone('12')).toBe('••••');
    expect(bpsToPercent(1800)).toBe(18);
    expect(bpsToPercent(1250)).toBe(12.5);
    expect(bpsToPercent(-5)).toBe(0);
  });

  it('rejects unauthenticated requests with 401 on all 3 routes', async () => {
    const h = await createFinancePaymentsHarness();
    await expect(h.controller.fetchPayments(undefined, {})).rejects.toThrow(PaymentsUnauthenticatedException);
    await expect(h.controller.fetchPaymentsByMember(undefined, FIXTURE_MEMBER_ID, {})).rejects.toThrow(PaymentsUnauthenticatedException);
    await expect(h.controller.fetchPaymentsRoot(undefined, {})).rejects.toThrow(PaymentsUnauthenticatedException);
  });

  it('returns masked payment rows with refund reversal journal traceability and hashes search in cache key', async () => {
    const h = await createFinancePaymentsHarness();
    h.readRepo.findPaginated.mockResolvedValue({
      rows: [MOCK_RAW_PAYMENT_ROW, MOCK_RAW_REFUNDED_PAYMENT_ROW],
      total: 2,
    });

    const res = await h.controller.fetchPayments(ACTOR, {
      branchId: 'all',
      search: 'rohit@example.com',
      method: PaymentMethodFilter.UPI,
      status: PaymentStatusFilter.DUE,
      page: 1,
      limit: 10,
    });

    expect(res.data.total).toBe(2);
    expect(res.data.payments[0]?.member?.email).toBe('r***@example.com');
    expect(res.data.payments[0]?.member?.phone).toBe('••••••3210');
    expect(res.data.payments[0]?.taxRate).toBe(18);
    expect(res.data.payments[0]?.type).toBe('PAYMENT');
    expect(res.data.payments[1]?.type).toBe('REFUND');
    expect(res.data.payments[1]?.reversalJournalId).toBe(FIXTURE_JOURNAL_ID);
    const cacheKey = h.redisCache.buildKey.mock.calls[0]?.[2] as string;
    expect(cacheKey).not.toContain('rohit@example.com');
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(expect.objectContaining({ branchId: undefined, status: PaymentStatusFilter.DUE }));
    expect(h.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('serves cached payload directly on HIT', async () => {
    const h = await createFinancePaymentsHarness();
    const cachedResult = { data: PAYMENTS_MOCK_SCENARIOS.ACTIVE.data, meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNext: false, hasPrev: false }, message: 'cached' };
    h.redisCache.get.mockResolvedValue({ status: CACHE_HEADER_VALUES.HIT, value: cachedResult });
    const res = await h.controller.fetchPaymentsRoot(ACTOR, {});
    expect(res).toBe(cachedResult);
    expect(h.readRepo.findPaginated).not.toHaveBeenCalled();
  });

  it('validates UUIDs, handles missing branch/member 404, and sanitizes DB errors to safe 500', async () => {
    const h = await createFinancePaymentsHarness();
    await expect(h.controller.fetchPayments(ACTOR, { branchId: 'b1' })).rejects.toThrow(PaymentsInvalidIdException);
    await expect(h.controller.fetchPaymentsByMember(ACTOR, 'm1', {})).rejects.toThrow(PaymentsInvalidIdException);

    h.readRepo.existsActiveBranch.mockResolvedValueOnce(false);
    await expect(h.controller.fetchPayments(ACTOR, { branchId: FIXTURE_BRANCH_ID })).rejects.toThrow(PaymentsBranchNotFoundException);

    h.readRepo.existsActiveMember.mockResolvedValueOnce(false);
    await expect(h.controller.fetchPaymentsByMember(ACTOR, FIXTURE_MEMBER_ID, {})).rejects.toThrow(PaymentsMemberNotFoundException);

    h.readRepo.findPaginated.mockRejectedValueOnce(new Error('PG syntax password leak'));
    await expect(h.controller.fetchPayments(ACTOR, {})).rejects.toThrow(PaymentsQueryFailedException);
  });

  it('formats PII-masked markdown for RAG projections and handles empty state', () => {
    const md = mapPaymentsToRag(PAYMENTS_MOCK_SCENARIOS.ACTIVE.data);
    expect(md).toContain('INV-2026-1001');
    expect(md).not.toContain('rohit.mehta@example.com');
    expect(md).not.toContain('9876543210');
    expect(mapPaymentsToRag(PAYMENTS_MOCK_SCENARIOS.EMPTY.data)).toContain('No matching payments found.');
  });

  it('validates AdminPaymentsListQueryDto and AdminMemberPaymentsQueryDto via class-validator', async () => {
    const validList = plainToInstance(AdminPaymentsListQueryDto, {
      page: PAYMENTS_LIMITS.MAX_PAGE,
      limit: PAYMENTS_LIMITS.MAX_LIMIT,
      method: PaymentMethodFilter.BANK_TRANSFER,
      status: PaymentStatusFilter.DUE,
      sortKey: 'paidAt',
      sortDir: 'desc',
      format: 'rag',
    });
    expect(await validate(validList)).toHaveLength(0);

    const invalidList = plainToInstance(AdminPaymentsListQueryDto, {
      page: PAYMENTS_LIMITS.MAX_PAGE + 1,
      limit: PAYMENTS_LIMITS.MAX_LIMIT + 1,
      method: 'NetBanking',
      status: 'UNKNOWN',
      sortKey: 'secret',
      sortDir: 'random',
      format: 'csv',
    });
    expect((await validate(invalidList)).map((e) => e.property).sort()).toEqual([
      'format', 'limit', 'method', 'page', 'sortDir', 'sortKey', 'status',
    ]);

    const invalidMember = plainToInstance(AdminMemberPaymentsQueryDto, { page: PAYMENTS_LIMITS.MAX_PAGE + 1 });
    expect((await validate(invalidMember)).map((e) => e.property)).toEqual(['page']);
  });
});
