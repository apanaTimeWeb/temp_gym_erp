// RESPONSIBILITY: Unit tests covering list/stats, DB error bubbling, enum mapping, URL safety, PG error codes, and CRUD (Rules 20, 46, 71, 95, 103, 109, 118).
// FLOW: Jest -> createExpenseRegisterTestHarness -> verifies happy, error, and security branches.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  isValidExpenseCivilDate,
  resolveExpenseDateRange,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-domain/manager-expense-register-and-reporting.domain';
import {
  ManagerExpenseDuplicateReferenceException,
  ManagerExpenseEmptyUpdateException,
  ManagerExpenseInvalidDateRangeException,
  ManagerExpenseInvalidPaymentModeException,
  ManagerExpenseInvalidReceiptUrlException,
  ManagerExpenseNotFoundException,
  ManagerExpenseQueryFailedException,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-exceptions/manager-expense-register-and-reporting.exceptions';
import { mapExpenseRowToWire } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-mappers/manager-expense-register-and-reporting.mapper';
import { ManagerExpenseRegisterAndReportingReadRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-repositories/manager-expense-register-and-reporting-read.repository';
import { EXPENSE_REGISTER_SEED_IDS } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-tests/fixtures/manager-expense-register-and-reporting-mock-scenarios';
import {
  createExpenseRegisterTestHarness,
  type ExpenseRegisterHarnessDeps,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-tests/harness/expense-register-and-reporting.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { TransactionSession } from '@/infrastructure/database/unit-of-work.service';
import type { DataSource, EntityManager } from 'typeorm';

const ACTOR: AuthenticatedActor = {
  userId: EXPENSE_REGISTER_SEED_IDS.USER_ID,
  role: UserRole.MANAGER,
  deviceSessionId: EXPENSE_REGISTER_SEED_IDS.SESSION_ID,
  permVersion: 1,
};

function buildHarness(): {
  deps: ExpenseRegisterHarnessDeps;
  harness: ReturnType<typeof createExpenseRegisterTestHarness>;
} {
  const fakeDataSource = {} as DataSource;
  const fakeManager = {} as EntityManager;
  const deps: ExpenseRegisterHarnessDeps = {
    tenantContext: {
      getGymId: jest.fn().mockReturnValue(EXPENSE_REGISTER_SEED_IDS.GYM_ID),
      getBranchId: jest.fn().mockReturnValue(EXPENSE_REGISTER_SEED_IDS.BRANCH_ID),
      getRequestId: jest.fn().mockReturnValue(EXPENSE_REGISTER_SEED_IDS.REQUEST_ID),
    },
    tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue(fakeDataSource) },
    unitOfWork: {
      execute: jest.fn(async (_ds: DataSource, work: (s: TransactionSession) => Promise<unknown>) =>
        work({ manager: fakeManager, onAfterCommit: jest.fn() }),
      ),
    } as ExpenseRegisterHarnessDeps['unitOfWork'],
    idempotency: {
      executeOnce: jest.fn(
        async (_input: unknown, action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => {
          const res = await action();
          return { replayed: false, statusCode: res.statusCode, body: res.body };
        },
      ),
    } as ExpenseRegisterHarnessDeps['idempotency'],
    readRepo: {
      findBusinessTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
      findPaginated: jest.fn(),
      findById: jest.fn(),
      computeStats: jest.fn(),
    } as unknown as ExpenseRegisterHarnessDeps['readRepo'],
    writeRepo: {
      insertExpense: jest.fn(),
      updateExpense: jest.fn(),
      softDeleteExpense: jest.fn(),
    } as unknown as ExpenseRegisterHarnessDeps['writeRepo'],
  };
  return { deps, harness: createExpenseRegisterTestHarness(deps) };
}

const RAW_ROW = {
  id: EXPENSE_REGISTER_SEED_IDS.EXPENSE_ID,
  title: 'Electricity Bill',
  category: 'Electricity',
  amount_minor: 300000,
  tax_amount_minor: 0,
  currency: 'INR',
  expense_date: '2026-12-26',
  status: 'APPROVED' as const,
  bill_number: 'BILL-01',
  notes: null,
  receipt_url: 'https://example.com/r.pdf',
  vendor: 'MSEB',
  payment_mode: 'ONLINE_GATEWAY' as const,
  approved_by_user_id: EXPENSE_REGISTER_SEED_IDS.USER_ID,
  created_at: new Date('2026-12-26T08:00:00.000Z'),
  updated_at: new Date('2026-12-26T08:00:00.000Z'),
};

describe('ManagerExpenseRegisterAndReporting — Service & Controller Unit Tests', () => {
  it('lists paginated expenses with enum mapping (APPROVED->PAID, ONLINE_GATEWAY->NetBanking)', async () => {
    const { deps, harness } = buildHarness();
    deps.readRepo.findPaginated.mockResolvedValue({ rows: [RAW_ROW], total: 1 });

    const res = await harness.queryController.listExpenses(ACTOR, { page: 1, limit: 10 });
    expect(res.data.expenses[0]?.status).toBe('PAID');
    expect(res.data.expenses[0]?.paymentMode).toBe('NetBanking');
    expect(res.data.expenses[0]?.amount).toBe(300000);
    expect(res.meta.total).toBe(1);
  });

  it('rejects inverted custom date range, bubbles DB failures as 500, and throws 404 on missing row', async () => {
    const { deps, harness } = buildHarness();
    await expect(
      harness.queryService.listExpenses({ range: 'custom', startDate: '2026-12-31', endDate: '2026-12-01' }),
    ).rejects.toThrow(ManagerExpenseInvalidDateRangeException);

    deps.readRepo.findById.mockResolvedValue(null);
    await expect(harness.queryService.getExpenseById(EXPENSE_REGISTER_SEED_IDS.EXPENSE_ID)).rejects.toThrow(
      ManagerExpenseNotFoundException,
    );

    deps.readRepo.computeStats.mockRejectedValue(new Error('PG down'));
    await expect(harness.queryService.getExpenseStats({ range: 'this_month' })).rejects.toThrow(
      ManagerExpenseQueryFailedException,
    );
  });

  it('rejects unsupported paymentMode, unsafe receiptUrl, and maps PG 23505 to 409', async () => {
    const { deps, harness } = buildHarness();
    await expect(
      harness.orchestrator.createExpense(
        ACTOR,
        { title: 'Fuel', category: 'Misc', amount: 50000, date: '2026-12-26', status: 'PENDING', paymentMode: 'Other' },
        EXPENSE_REGISTER_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(ManagerExpenseInvalidPaymentModeException);

    await expect(
      harness.orchestrator.createExpense(
        ACTOR,
        { title: 'Fuel', category: 'Misc', amount: 50000, date: '2026-12-26', status: 'PENDING', receiptUrl: 'javascript:alert(1)' },
        EXPENSE_REGISTER_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(ManagerExpenseInvalidReceiptUrlException);

    deps.writeRepo.insertExpense.mockRejectedValue({ driverError: { code: '23505' } });
    await expect(
      harness.orchestrator.createExpense(
        ACTOR,
        { title: 'Fuel', category: 'Misc', amount: 50000, date: '2026-12-26', status: 'PAID', referenceNo: 'BILL-01' },
        EXPENSE_REGISTER_SEED_IDS.IDEMPOTENCY_KEY,
      ),
    ).rejects.toThrow(ManagerExpenseDuplicateReferenceException);
  });

  it('handles create, empty-PATCH guard, and soft delete idempotently', async () => {
    const { deps, harness } = buildHarness();
    deps.writeRepo.insertExpense.mockResolvedValue(EXPENSE_REGISTER_SEED_IDS.EXPENSE_ID);
    deps.readRepo.findById.mockResolvedValue(RAW_ROW);

    const created = await harness.orchestrator.createExpense(
      ACTOR,
      { title: '<b>Electricity Bill</b>', category: 'Electricity', amount: 300000, date: '2026-12-26', status: 'PAID', paymentMode: 'NetBanking' },
      EXPENSE_REGISTER_SEED_IDS.IDEMPOTENCY_KEY,
    );
    expect(created.statusCode).toBe(HttpStatus.CREATED);
    expect(deps.writeRepo.insertExpense).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ title: 'Electricity Bill', status: 'APPROVED', paymentMode: 'ONLINE_GATEWAY' }),
    );

    await expect(
      harness.orchestrator.updateExpense(ACTOR, EXPENSE_REGISTER_SEED_IDS.EXPENSE_ID, {}, EXPENSE_REGISTER_SEED_IDS.IDEMPOTENCY_KEY),
    ).rejects.toThrow(ManagerExpenseEmptyUpdateException);

    deps.writeRepo.softDeleteExpense.mockResolvedValue(undefined);
    const deleted = await harness.orchestrator.deleteExpense(
      ACTOR,
      EXPENSE_REGISTER_SEED_IDS.EXPENSE_ID,
      EXPENSE_REGISTER_SEED_IDS.IDEMPOTENCY_KEY,
    );
    expect(deleted.body.data).toEqual({ id: EXPENSE_REGISTER_SEED_IDS.EXPENSE_ID });
  });

  it('rejects impossible calendar dates like 2026-02-31 and guards invalid timestamps in mapper', () => {
    expect(isValidExpenseCivilDate('2026-02-31')).toBe(false);
    expect(isValidExpenseCivilDate('2026-02-28')).toBe(true);
    expect(resolveExpenseDateRange('custom', 'Asia/Kolkata', '2026-02-31', '2026-03-01').invalid).toBe(true);

    const mapped = mapExpenseRowToWire({ ...RAW_ROW, created_at: 'not-a-date', updated_at: 'not-a-date' });
    expect(mapped.createdAt).toBe('');
    expect(mapped.updatedAt).toBe('');
  });

  it('applies statement_timeout, orders timezone lookup by updated_at DESC, and releases QueryRunner', async () => {
    const query = jest.fn(async (sql: string, _params?: unknown[]) => {
      if (sql.includes('business_timezone')) return [{ business_timezone: 'UTC' }];
      return [];
    });
    const connect = jest.fn(async () => undefined);
    const release = jest.fn(async () => undefined);
    const repo = new ManagerExpenseRegisterAndReportingReadRepository({
      getCurrentTenantDataSource: jest.fn(async () => ({
        createQueryRunner: () => ({ connect, query, release }),
      })),
    } as unknown as TenantDataSourceManagerService);

    const tz = await repo.findBusinessTimezone(EXPENSE_REGISTER_SEED_IDS.GYM_ID);
    expect(tz).toBe('UTC');
    expect(query.mock.calls[0]?.[0]).toContain('SET statement_timeout');
    expect(query.mock.calls[1]?.[0]).toContain('ORDER BY ts."updated_at" DESC');
    expect(query.mock.calls[query.mock.calls.length - 1]?.[0]).toBe('RESET statement_timeout');
    expect(release).toHaveBeenCalledTimes(1);
  });
});
