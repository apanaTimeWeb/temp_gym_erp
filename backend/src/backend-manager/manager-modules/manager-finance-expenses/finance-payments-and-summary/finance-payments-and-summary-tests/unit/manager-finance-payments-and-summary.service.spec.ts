// RESPONSIBILITY: Unit tests verifying Rule 118 net revenue, formula-safe CSV export, PDF 501, CONTRACT_CONFLICT 409, and DB error bubbling.
// FLOW: Jest -> createFinancePaymentsTestHarness -> verifies happy, security, and failure paths.

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  isValidFinanceCivilDate,
  resolveFinanceDateRange,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-domain/manager-finance-payments-and-summary.domain';
import {
  ManagerFinanceInvalidDateRangeException,
  ManagerFinancePaymentCollectionConflictException,
  ManagerFinancePdfExportUnavailableException,
  ManagerFinanceQueryFailedException,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-exceptions/manager-finance-payments-and-summary.exceptions';
import { mapPaymentRowToWire } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-mappers/manager-finance-payments-and-summary.mapper';
import { ManagerFinancePaymentsAndSummarySummaryRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-repositories/manager-finance-payments-and-summary-summary.repository';
import { FINANCE_PAYMENTS_SEED_IDS } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-tests/fixtures/manager-finance-payments-and-summary-mock-scenarios';
import {
  createFinancePaymentsTestHarness,
  type FinancePaymentsHarnessDeps,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-tests/harness/finance-payments-and-summary.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

const ACTOR: AuthenticatedActor = {
  userId: FINANCE_PAYMENTS_SEED_IDS.USER_ID,
  role: UserRole.MANAGER,
  deviceSessionId: FINANCE_PAYMENTS_SEED_IDS.SESSION_ID,
  permVersion: 1,
};

function buildHarness(): {
  deps: FinancePaymentsHarnessDeps;
  harness: ReturnType<typeof createFinancePaymentsTestHarness>;
} {
  const deps: FinancePaymentsHarnessDeps = {
    tenantContext: {
      getGymId: jest.fn().mockReturnValue(FINANCE_PAYMENTS_SEED_IDS.GYM_ID),
      getBranchId: jest.fn().mockReturnValue(FINANCE_PAYMENTS_SEED_IDS.BRANCH_ID),
      getRequestId: jest.fn().mockReturnValue(FINANCE_PAYMENTS_SEED_IDS.REQUEST_ID),
    },
    paymentsRepo: {
      findPaginated: jest.fn(),
      findByMemberId: jest.fn(),
      findForCsvExport: jest.fn(),
    } as unknown as FinancePaymentsHarnessDeps['paymentsRepo'],
    summaryRepo: {
      findBusinessTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
      fetchSummaryData: jest.fn(),
    } as unknown as FinancePaymentsHarnessDeps['summaryRepo'],
  };
  return { deps, harness: createFinancePaymentsTestHarness(deps) };
}

describe('ManagerFinancePaymentsAndSummary — Service & Controller Unit Tests', () => {
  it('computes Rule 118 net revenue (gross minus processed refunds) and defaulter overdue days', async () => {
    const { deps, harness } = buildHarness();
    deps.summaryRepo.fetchSummaryData.mockResolvedValue({
      totalGrossMinor: 500000,
      monthlyGrossMinor: 300000,
      gstCollectedMinor: 76271,
      totalPayments: 4,
      totalRefundsMinor: 50000,
      monthlyRefundsMinor: 20000,
      pendingAmountMinor: 120000,
      revenueByMethod: { UPI: 300000, Cash: 200000, Card: 0, NetBanking: 0, Cheque: 0, Other: 0 },
      monthlyData: [{ month: '2026-12', revenue: 280000, expenses: 90000 }],
      defaulters: [
        {
          id: 'sub-1',
          member_id: FINANCE_PAYMENTS_SEED_IDS.MEMBER_ID,
          member_name: 'Aarav',
          member_phone: '+919876543210',
          plan_name: 'Gold',
          due_minor: 120000,
          end_date: '2026-12-20',
        },
      ],
      todayDate: '2026-12-26',
    });

    const summary = await harness.queryController.fetchSummary(ACTOR, { range: 'this_month' });
    expect(summary.totalRevenue).toBe(450000);
    expect(summary.netRevenue).toBe(450000);
    expect(summary.monthlyRevenue).toBe(280000);
    expect(summary.defaulters[0]?.daysOverdue).toBe(6);
  });

  it('rejects inverted custom range and bubbles DB failure as 500 (never fakes zero)', async () => {
    const { deps, harness } = buildHarness();
    await expect(
      harness.queryService.getFinanceSummary({ range: 'custom', startDate: '2026-12-31', endDate: '2026-12-01' }),
    ).rejects.toThrow(ManagerFinanceInvalidDateRangeException);

    deps.paymentsRepo.findPaginated.mockRejectedValue(new Error('PG timeout'));
    await expect(harness.queryService.listPayments({ page: 1, limit: 10 })).rejects.toThrow(
      ManagerFinanceQueryFailedException,
    );
  });

  it('neutralizes CSV formula injection (CWE-1236) with Amount (INR) header and returns 501 for PDF', async () => {
    const { deps, harness } = buildHarness();
    deps.paymentsRepo.findForCsvExport.mockResolvedValue([
      {
        id: FINANCE_PAYMENTS_SEED_IDS.PAYMENT_ID,
        member_id: FINANCE_PAYMENTS_SEED_IDS.MEMBER_ID,
        amount_minor: 300000,
        gst_amount_minor: 0,
        discount_minor: 0,
        method: 'ONLINE_GATEWAY',
        status: 'SETTLED',
        invoice_number: 'INV-1',
        receipt_number: null,
        coupon_code: null,
        notes: null,
        paid_at: new Date('2026-12-26T09:00:00.000Z'),
        created_at: new Date('2026-12-26T09:00:00.000Z'),
        member_name: '=CMD|calc',
        member_email: 'a@b.com',
        member_phone: '+919999999999',
        plan_name: 'Gold',
      },
    ]);

    const csvRes = await harness.queryController.exportPayments(ACTOR, { format: 'csv' });
    const decoded = decodeURIComponent(csvRes.url.replace('data:text/csv;charset=utf-8,', ''));
    expect(decoded).toContain('"Amount (INR)"');
    expect(decoded).toContain(`"'=CMD|calc"`);
    expect(decoded).toContain('"3000.00"');

    await expect(harness.queryController.exportPayments(ACTOR, { format: 'pdf' })).rejects.toThrow(
      ManagerFinancePdfExportUnavailableException,
    );
  });

  it('fails closed with 409 CONTRACT_CONFLICT on legacy POST /manager/finance/payments', () => {
    const { harness } = buildHarness();
    expect(() =>
      harness.commandController.createPayment(ACTOR, {
        memberId: FINANCE_PAYMENTS_SEED_IDS.MEMBER_ID,
        amount: 300000,
        method: 'UPI',
      }),
    ).toThrow(ManagerFinancePaymentCollectionConflictException);
  });

  it('rejects impossible calendar date 2026-02-31 and guards invalid timestamps in mapper', () => {
    expect(isValidFinanceCivilDate('2026-02-31')).toBe(false);
    expect(isValidFinanceCivilDate('2026-02-28')).toBe(true);
    expect(resolveFinanceDateRange('custom', 'Asia/Kolkata', '2026-02-31', '2026-03-01').invalid).toBe(true);

    const mapped = mapPaymentRowToWire({
      id: FINANCE_PAYMENTS_SEED_IDS.PAYMENT_ID,
      member_id: FINANCE_PAYMENTS_SEED_IDS.MEMBER_ID,
      amount_minor: 1000,
      gst_amount_minor: 0,
      discount_minor: 0,
      method: 'UPI',
      status: 'PAID',
      invoice_number: 'INV-BAD-DATE',
      receipt_number: null,
      coupon_code: null,
      notes: null,
      paid_at: 'not-a-date',
      created_at: 'not-a-date',
      member_name: 'Aarav',
      member_email: 'a@b.com',
      member_phone: '+919999999999',
      plan_name: 'Gold',
    });
    expect(mapped.paidAt).toBe('');
  });

  it('applies statement_timeout, orders timezone lookup by updated_at DESC, and releases QueryRunner', async () => {
    const query = jest.fn(async (sql: string, _params?: unknown[]) => {
      if (sql.includes('business_timezone')) return [{ business_timezone: 'UTC' }];
      return [];
    });
    const release = jest.fn(async () => undefined);
    const repo = new ManagerFinancePaymentsAndSummarySummaryRepository({
      getCurrentTenantDataSource: jest.fn(async () => ({
        createQueryRunner: () => ({ connect: jest.fn(async () => undefined), query, release }),
      })),
    } as unknown as TenantDataSourceManagerService);

    expect(await repo.findBusinessTimezone(FINANCE_PAYMENTS_SEED_IDS.GYM_ID)).toBe('UTC');
    expect(query.mock.calls[0]?.[0]).toContain('SET statement_timeout');
    expect(query.mock.calls[1]?.[0]).toContain('ORDER BY ts."updated_at" DESC');
    expect(query.mock.calls[query.mock.calls.length - 1]?.[0]).toBe('RESET statement_timeout');
    expect(release).toHaveBeenCalledTimes(1);
  });
});
