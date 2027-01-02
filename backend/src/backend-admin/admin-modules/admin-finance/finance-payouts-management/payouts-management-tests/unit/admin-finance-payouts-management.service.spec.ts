// RESPONSIBILITY: Unit tests for finance-payouts-management service, BigInt P&L/KPI math, tenant-alias safety, and error handling.
// FLOW: Jest -> createFinancePayoutsHarness() -> controller/service/domain assertions (zero Selenium/E2E/HTTP API testing).

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import {
  PAYOUTS_LIMITS,
  PayoutStatusFilter,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';
import {
  buildPnlEntry,
  computePayoutsKpis,
  sortPnlEntries,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-domain/admin-finance-payouts-management.domain';
import {
  AdminPayoutsListQueryDto,
  AdminPayoutsPnlQueryDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-dto/admin-finance-payouts-management-query.dto';
import {
  PayoutsBranchNotFoundException,
  PayoutsInvalidIdException,
  PayoutsInvalidMonthException,
  PayoutsQueryFailedException,
  PayoutsRecordNotFoundException,
  PayoutsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-exceptions/admin-finance-payouts-management.exceptions';
import {
  mapPayoutDetailToRag,
  mapPayoutKpisToRag,
  mapPayoutsListToRag,
  mapPnlToRag,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-mappers/admin-finance-payouts-management-rag.mapper';
import { AdminFinancePayoutsManagementCommandService } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-services/admin-finance-payouts-management-command.service';
import {
  FIXTURE_ADMIN_USER_ID,
  FIXTURE_BRANCH_ID,
  FIXTURE_PAYOUT_ID,
  MOCK_KPI_WIRE,
  MOCK_PAYOUT_WIRE,
  MOCK_PNL_WIRE,
  MOCK_RAW_PAYOUT_ROW,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-tests/fixtures/admin-finance-payouts-management-mock-scenarios';
import { createFinancePayoutsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-tests/harness/finance-payouts-management.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: FIXTURE_ADMIN_USER_ID,
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-payouts-test',
  permVersion: 1,
};

describe('AdminFinancePayoutsManagementQueryService & Controller', () => {
  it('computes exact BigInt P&L (including negative loss), sorts deterministically, and guards mixed-currency KPIs', () => {
    const lossEntry = buildPnlEntry({
      branch_id: FIXTURE_BRANCH_ID, branch_name: 'Loss Branch', month: '2026-12', currency: 'INR',
      revenue_minor: '100000', tax_minor: '18000', staff_cost_minor: '80000',
      rent_utilities_minor: '50000', marketing_minor: '10000', misc_expenses_minor: '5000',
    });
    expect(lossEntry.cogs).toBe(0);
    expect(lossEntry.grossProfitMinor).toBe('100000');
    expect(lossEntry.ebitdaMinor).toBe('-45000');
    expect(lossEntry.netProfitMinor).toBe('-63000');

    const sorted = sortPnlEntries([lossEntry, MOCK_PNL_WIRE], 'netProfit', 'desc');
    expect(sorted[0]?.netProfitMinor).toBe('160000');

    const kpis = computePayoutsKpis([
      { currency: 'USD', gross_revenue_minor: '5000', staff_payroll_minor: '1000', operational_expenses_minor: '0', platform_fee_minor: '0', net_profit_minor: '4000', pending_count: 1 },
      { currency: 'INR', gross_revenue_minor: '900000', staff_payroll_minor: '200000', operational_expenses_minor: '100000', platform_fee_minor: '25000', net_profit_minor: '575000', pending_count: 2 },
    ]);
    expect(kpis.currency).toBe('INR');
    expect(kpis.hasMixedCurrencies).toBe(true);
    expect(kpis.totalExpensesMinor).toBe('325000');
    expect(kpis.pendingPayouts).toBe(3);
  });

  it('rejects unauthenticated requests with 401 on all 4 routes', async () => {
    const h = await createFinancePayoutsHarness();
    await expect(h.controller.fetchPayouts(undefined, {})).rejects.toThrow(PayoutsUnauthenticatedException);
    await expect(h.controller.fetchPnL(undefined, {})).rejects.toThrow(PayoutsUnauthenticatedException);
    await expect(h.controller.fetchKpis(undefined, {})).rejects.toThrow(PayoutsUnauthenticatedException);
    await expect(h.controller.fetchPayoutById(undefined, FIXTURE_PAYOUT_ID)).rejects.toThrow(PayoutsUnauthenticatedException);
  });

  it('maps payout rows, treats query.gymId strictly as branch alias inside JWT gymId, and hits cache', async () => {
    const h = await createFinancePayoutsHarness();
    h.readRepo.findPaginated.mockResolvedValue({ rows: [MOCK_RAW_PAYOUT_ROW], total: 1 });
    const res = await h.controller.fetchPayouts(ACTOR, {
      gymId: FIXTURE_BRANCH_ID, month: '2026-12', status: PayoutStatusFilter.PAID, page: 1, limit: 10,
    });
    expect(res.data[0]?.netProfitMinor).toBe('30150000');
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(expect.objectContaining({ branchId: FIXTURE_BRANCH_ID, month: '2026-12' }));
    expect(h.redisCache.set).toHaveBeenCalledTimes(1);

    h.redisCache.get
      .mockResolvedValueOnce({ status: CACHE_HEADER_VALUES.MISS, value: null })
      .mockResolvedValueOnce({ status: CACHE_HEADER_VALUES.HIT, value: res });
    const cached = await h.controller.fetchPayouts(ACTOR, { gymId: FIXTURE_BRANCH_ID, month: '2026-12', status: PayoutStatusFilter.PAID, page: 1, limit: 10 });
    expect(cached).toBe(res);
  });

  it('validates UUID/month, returns 404 on missing branch/payout, and hides raw DB errors behind safe 500', async () => {
    const h = await createFinancePayoutsHarness();
    await expect(h.controller.fetchPayouts(ACTOR, { gymId: 'g1' })).rejects.toThrow(PayoutsInvalidIdException);
    await expect(h.controller.fetchPnL(ACTOR, { month: '0000-13' })).rejects.toThrow(PayoutsInvalidMonthException);
    await expect(h.controller.fetchPayoutById(ACTOR, 'bad-id')).rejects.toThrow(PayoutsInvalidIdException);

    h.readRepo.existsActiveBranch.mockResolvedValueOnce(false);
    await expect(h.controller.fetchKpis(ACTOR, { branchId: FIXTURE_BRANCH_ID })).rejects.toThrow(PayoutsBranchNotFoundException);

    h.readRepo.findById.mockResolvedValueOnce(null);
    await expect(h.controller.fetchPayoutById(ACTOR, FIXTURE_PAYOUT_ID)).rejects.toThrow(PayoutsRecordNotFoundException);

    h.pnlRepo.fetchBranchMonthlyPnl.mockRejectedValueOnce(new Error('PG internal secret'));
    await expect(h.controller.fetchPnL(ACTOR, {})).rejects.toThrow(PayoutsQueryFailedException);
  });

  it('unwraps fetchKpis, fetchPnL, and fetchPayoutById so ResponseInterceptor does not double-wrap (BUG-0114)', async () => {
    const h = await createFinancePayoutsHarness();
    h.readRepo.aggregateKpis.mockResolvedValueOnce([
      { currency: 'INR', gross_revenue_minor: '950000', staff_payroll_minor: '0', operational_expenses_minor: '400000', platform_fee_minor: '28500', net_profit_minor: '521500', pending_count: 1 },
    ]);
    const kpis = await h.controller.fetchKpis(ACTOR, {});
    expect(kpis).not.toHaveProperty('data');
    expect(kpis.currency).toBe('INR');
    expect(kpis.pendingPayouts).toBe(1);

    h.pnlRepo.fetchBranchMonthlyPnl.mockResolvedValueOnce([
      { branch_id: FIXTURE_BRANCH_ID, branch_name: 'Bandra Flagship', month: '2026-12', currency: 'INR', revenue_minor: '950000', tax_minor: '0', staff_cost_minor: '0', rent_utilities_minor: '400000', marketing_minor: '0', misc_expenses_minor: '0' },
    ]);
    const pnl = await h.controller.fetchPnL(ACTOR, {});
    expect(Array.isArray(pnl)).toBe(true);
    expect(pnl[0]?.netProfitMinor).toBe('550000');

    h.readRepo.findById.mockResolvedValueOnce(MOCK_RAW_PAYOUT_ROW);
    const detail = await h.controller.fetchPayoutById(ACTOR, FIXTURE_PAYOUT_ID);
    expect(detail).not.toHaveProperty('data');
    expect(detail.netProfitMinor).toBe('30150000');
  });

  it('formats RAG markdown projections for list, detail, P&L, and KPI endpoints', () => {
    expect(mapPayoutsListToRag([MOCK_PAYOUT_WIRE])).toContain('30150000 INR minor');
    expect(mapPayoutsListToRag([])).toContain('No matching payouts found.');
    expect(mapPayoutDetailToRag(MOCK_PAYOUT_WIRE)).toContain(FIXTURE_PAYOUT_ID);
    expect(mapPnlToRag([MOCK_PNL_WIRE])).toContain('EBITDA: 250000');
    expect(mapPayoutKpisToRag(MOCK_KPI_WIRE)).toContain('Pending Payouts: 1');
  });

  it('validates AdminPayoutsListQueryDto and AdminPayoutsPnlQueryDto bounds/enums via class-validator', async () => {
    const validList = plainToInstance(AdminPayoutsListQueryDto, {
      page: PAYOUTS_LIMITS.MAX_PAGE,
      limit: PAYOUTS_LIMITS.MAX_LIMIT,
      status: PayoutStatusFilter.PAID,
      sortKey: 'netProfit',
      sortDir: 'asc',
      format: 'rag',
    });
    expect(await validate(validList)).toHaveLength(0);

    const invalidList = plainToInstance(AdminPayoutsListQueryDto, {
      page: PAYOUTS_LIMITS.MAX_PAGE + 1,
      limit: PAYOUTS_LIMITS.MAX_LIMIT + 1,
      status: 'paid',
      sortKey: 'secret',
      sortDir: 'random',
      format: 'xml',
    });
    expect((await validate(invalidList)).map((e) => e.property).sort()).toEqual([
      'format', 'limit', 'page', 'sortDir', 'sortKey', 'status',
    ]);

    const invalidPnl = plainToInstance(AdminPayoutsPnlQueryDto, { sortKey: 'password', format: 'csv' });
    expect((await validate(invalidPnl)).map((e) => e.property).sort()).toEqual(['format', 'sortKey']);
  });

  it('blocks rejecting PROCESSING payouts and posts balanced PAYOUT_PAYABLE/CASH_BANK ledger entries on settlement', async () => {
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: jest.fn<Promise<unknown[]>, [string, unknown[]?]>(async (sql: string, params?: unknown[]) => {
        queries.push({ sql, params });
        if (sql.includes('FROM "payouts"')) {
          return [{ id: FIXTURE_PAYOUT_ID, branch_id: FIXTURE_BRANCH_ID, status: 'PROCESSING', amount_minor: 75000, currency: 'INR', reference_code: 'REF-1' }];
        }
        if (sql.includes('FROM "ledger_accounts"')) return [{ id: `acct-${String(params?.[1] ?? 'x')}` }];
        return [];
      }),
      getRepository: jest.fn(() => ({ insert: jest.fn().mockResolvedValue({}) })),
      insert: jest.fn().mockResolvedValue({}),
    };
    const svc = new AdminFinancePayoutsManagementCommandService(
      { getGymId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', getRequestId: () => 'req-pay-1' } as never,
      { getCurrentTenantDataSource: async () => ({}) } as never,
      { execute: async (_ds: unknown, fn: (s: { manager: unknown }) => Promise<unknown>) => fn({ manager }) } as never,
      { executeOnce: async (_in: unknown, fn: () => Promise<unknown>) => fn() } as never,
      { buildKey: (...p: string[]) => p.join(':'), set: jest.fn().mockResolvedValue(undefined) } as never,
    );
    await expect(
      svc.rejectPayout(ACTOR, FIXTURE_PAYOUT_ID, 'Too late', '44444444-4444-4444-8444-444444444446'),
    ).rejects.toMatchObject({ status: 409, response: expect.objectContaining({ errorCode: 'PAYOUTS.STATUS.INVALID_TRANSITION' }) });

    queries.length = 0;
    const settled = await svc.settlePayout(ACTOR, FIXTURE_PAYOUT_ID, 'UTR-123', '44444444-4444-4444-8444-444444444447');
    expect(settled).toMatchObject({ statusCode: 200 });
    expect(queries.some((q) => q.params?.includes('PAYOUT_PAYABLE'))).toBe(true);
    expect(queries.some((q) => q.params?.includes('CASH_BANK'))).toBe(true);
    const ledgerInserts = queries.filter((q) => q.sql.includes('INSERT INTO "ledger_entries"'));
    expect(ledgerInserts).toHaveLength(1);
    expect(ledgerInserts[0]?.sql).toContain("'DEBIT'");
    expect(ledgerInserts[0]?.sql).toContain("'CREDIT'");
    expect(ledgerInserts[0]?.sql).toContain("'PAYOUT_SETTLED'");
  });
});
