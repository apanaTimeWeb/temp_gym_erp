// RESPONSIBILITY: Unit tests for BIGINT running balances, per-currency isolation, sorting, auth/404/500 guards, and RAG formatters.
// FLOW: Jest -> createStaffLedgerHarness() -> verifies controller/service/domain helpers.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  buildLedgerEntriesWithRunningBalance,
  resolveTenantPeriodMonth,
  sortLedgerEntries,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-domain/admin-finance-staff-ledger-management.domain';
import {
  StaffLedgerListQueryDto,
  StaffLedgerSummaryQueryDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-dto/admin-finance-staff-ledger-management-query.dto';
import {
  StaffLedgerBranchNotFoundException,
  StaffLedgerInvalidIdException,
  StaffLedgerQueryFailedException,
  StaffLedgerStaffNotFoundException,
  StaffLedgerUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-exceptions/admin-finance-staff-ledger-management.exceptions';
import {
  mapStaffLedgerEntriesToRag,
  mapStaffLedgerSummaryToRag,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-mappers/admin-finance-staff-ledger-management-rag.mapper';
import { LedgerEntryDirection } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/ledger-entry.entity';
import {
  MOCK_LEDGER_ENTRY,
  MOCK_LEDGER_SUMMARY,
  STAFF_LEDGER_MOCK_SCENARIOS,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-tests/fixtures/admin-finance-staff-ledger-management-mock-scenarios';
import { createStaffLedgerHarness } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-tests/harness/finance-staff-ledger-management.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const REQ_ID = '99999999-9999-4999-8999-999999999999';
const STAFF_ID = '66666666-6666-4666-8666-666666666661';
const BRANCH_ID = '11111111-1111-4111-8111-111111111111';
const ACTOR: AuthenticatedActor = { userId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', role: UserRole.ADMIN, deviceSessionId: 'sess-1', permVersion: 1 };

function makeCache(): { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock; delMany: jest.Mock } {
  return {
    buildKey: jest.fn((ns: string, t: string, id: string) => `cache:${ns}:${t}:${id}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  };
}

describe('AdminFinanceStaffLedgerManagement Service & Domain', () => {
  it('computes exact per-currency BIGINT running balances, preserves order after sorting, and handles IST month boundary', () => {
    expect(resolveTenantPeriodMonth(new Date('2026-11-30T20:00:00Z'), 'Asia/Kolkata')).toBe('2026-12');
    const entries = buildLedgerEntriesWithRunningBalance([
      {
        id: '1', staff_id: STAFF_ID, journal_id: 'j1', created_at: '2026-12-01T10:00:00Z',
        entry_type: 'SALARY_GENERATED', direction: LedgerEntryDirection.CREDIT, amount_minor: '5000000',
        currency: 'INR', reference_type: 'PAYROLL', reference_id: 'r1', payment_method: null, narration: 'Dec salary',
      },
      {
        id: '2', staff_id: STAFF_ID, journal_id: 'j2', created_at: '2026-12-02T10:00:00Z',
        entry_type: 'ADVANCE_GIVEN', direction: LedgerEntryDirection.DEBIT, amount_minor: '1000000',
        currency: 'INR', reference_type: 'ADVANCE', reference_id: 'r2', payment_method: 'UPI', narration: null,
      },
      {
        id: '3', staff_id: STAFF_ID, journal_id: 'j3', created_at: '2026-12-03T10:00:00Z',
        entry_type: 'ADVANCE_GIVEN', direction: LedgerEntryDirection.DEBIT, amount_minor: '5000',
        currency: 'USD', reference_type: 'ADVANCE', reference_id: 'r3', payment_method: 'BANK_TRANSFER', narration: null,
      },
    ]);
    expect(entries[0]?.balanceMinor).toBe('5000000');
    expect(entries[1]?.balanceMinor).toBe('4000000');
    expect(entries[2]?.openingBalanceMinor).toBe('0');
    expect(entries[2]?.balanceMinor).toBe('-5000');
    expect(sortLedgerEntries(entries, 'date', 'desc')[0]?.id).toBe('3');
    expect(mapStaffLedgerSummaryToRag(MOCK_LEDGER_SUMMARY)).toContain('5000000');
    expect(mapStaffLedgerEntriesToRag([MOCK_LEDGER_ENTRY])).toContain('SALARY_GENERATED');
    expect(Object.keys(STAFF_LEDGER_MOCK_SCENARIOS)).toHaveLength(8);
  });

  it('serves summary and ledger, enforces auth/UUID/404 guards, and hides DB error details', async () => {
    const h = await createStaffLedgerHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      redisCache: makeCache(),
      summaryRepo: {
        existsActiveBranch: jest.fn().mockResolvedValue(false),
        getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
        getSummary: jest.fn().mockResolvedValue({
          total_staff: 4, active_staff: 3, payroll_total_minor: '5000000', payroll_paid_minor: '3000000',
          payroll_pending_minor: '2000000', paid_count: 1, pending_payroll_count: 1,
          open_dues_minor: '350000', open_dues_count: 1, advance_given_minor: '1000000',
          distinct_currencies: 2, primary_currency: 'INR',
        }),
      },
      ledgerRepo: {
        existsActiveStaff: jest.fn().mockResolvedValue(false),
        findEntriesByStaff: jest.fn().mockResolvedValue([]),
      },
    });

    await expect(h.queryController.fetchSummary(undefined, {})).rejects.toThrow(StaffLedgerUnauthenticatedException);
    await expect(h.queryController.fetchSummary(ACTOR, { branchId: 'b1' })).rejects.toThrow(StaffLedgerInvalidIdException);
    await expect(h.queryController.fetchSummary(ACTOR, { branchId: BRANCH_ID })).rejects.toThrow(StaffLedgerBranchNotFoundException);
    const sum = await h.queryController.fetchSummary(ACTOR, {});
    expect(sum.totalSalaryDueMinor).toBe('2350000');
    expect(sum.hasMixedCurrencies).toBe(true);
    expect(sum.pendingPaymentsCount).toBe(2);

    await expect(h.queryController.fetchStaffLedger(ACTOR, 's1', {})).rejects.toThrow(StaffLedgerInvalidIdException);
    await expect(h.queryController.fetchStaffLedger(ACTOR, STAFF_ID, {})).rejects.toThrow(StaffLedgerStaffNotFoundException);
    await h.moduleRef.close();

    const failH = await createStaffLedgerHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      redisCache: makeCache(),
      summaryRepo: { getTenantTimezone: jest.fn().mockRejectedValue(new Error('raw db secret')) },
    });
    await expect(failH.queryController.fetchSummary(ACTOR, {})).rejects.toThrow(StaffLedgerQueryFailedException);
    await failH.moduleRef.close();
  });

  it('validates summary and ledger query DTOs and rejects unknown fields', async () => {
    const validSum = plainToInstance(StaffLedgerSummaryQueryDto, { branchId: BRANCH_ID, format: 'rag' });
    expect(await validate(validSum, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const extraSum = plainToInstance(StaffLedgerSummaryQueryDto, { branchId: BRANCH_ID, gymId: 'override' });
    expect((await validate(extraSum, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);

    const validList = plainToInstance(StaffLedgerListQueryDto, { sortKey: 'balance', sortDir: 'desc', format: 'json' });
    expect(await validate(validList, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalidList = plainToInstance(StaffLedgerListQueryDto, { sortKey: 'bad_col', sortDir: 'up', format: 'csv' });
    expect((await validate(invalidList)).map((e) => e.property)).toEqual(expect.arrayContaining(['sortKey', 'sortDir', 'format']));
  });
});
