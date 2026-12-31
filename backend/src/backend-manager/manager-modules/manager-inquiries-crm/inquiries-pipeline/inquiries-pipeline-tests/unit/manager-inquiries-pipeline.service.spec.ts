// RESPONSIBILITY: Behavioral unit tests for inquiries-pipeline query & orchestrator flows (Rules 101, 109, 119).
// FLOW: Jest -> createInquiriesPipelineHarness() -> asserts real tenant scoping, validation, minor-unit math, and conflict guards.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  InquiryBillingCycle,
  InquiryLeadGender,
  InquiryPaymentMethod,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';
import {
  InquiryAlreadyConvertedException,
  InquiryInvalidConversionException,
  InquiryInvalidDateRangeException,
  InquiryInvalidIdException,
  InquiryNotFoundException,
  InquiryPlanPriceMissingException,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-exceptions/manager-inquiries-pipeline.exceptions';
import { InquiryStatus } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';
import { ManagerInquiriesPipelineReadRepository } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/manager-inquiries-pipeline-read.repository';
import { ManagerInquiriesPipelineOrchestratorService } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-services/manager-inquiries-pipeline-orchestrator.service';
import { createInquiriesPipelineHarness } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-tests/harness/inquiries-pipeline.harness';
import {
  buildSeededInquiries,
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_INQUIRY_ID,
  HARNESS_PLAN_ID,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-tests/harness/inquiries-pipeline.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

const ACTOR: AuthenticatedActor = {
  userId: '77777777-7777-4777-8777-777777777777',
  role: UserRole.MANAGER,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

const IDEM_KEY = '55555555-5555-4555-8555-555555555555';

describe('ManagerInquiriesPipeline', () => {
  it('lists paginated inquiries strictly scoped to JWT gymId and branchId', async () => {
    const h = await createInquiriesPipelineHarness();
    const seeded = buildSeededInquiries();
    h.readRepo.findPaginated.mockResolvedValue({ entities: seeded, total: 1 });

    const res = await h.queryService.findAllInquiries({ page: 1, limit: 10, format: 'json' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ gymId: HARNESS_GYM_ID, branchId: HARNESS_BRANCH_ID, page: 1, limit: 10 }),
    );
    expect(res.data.total).toBe(1);
    expect(res.data.inquiries[0]?.name).toBe('Rahul Sharma');
    expect(res.meta).toEqual({
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });

  it('rejects inverted date range and invalid UUID identifiers', async () => {
    const h = await createInquiriesPipelineHarness();
    await expect(
      h.queryService.findAllInquiries({ page: 1, limit: 10, format: 'json', startDate: '2026-12-31', endDate: '2026-12-01' }),
    ).rejects.toThrow(InquiryInvalidDateRangeException);
    await expect(h.queryService.findInquiryByIdOrThrow('not-a-uuid')).rejects.toThrow(
      InquiryInvalidIdException,
    );
  });

  it('throws InquiryNotFoundException when detail record is absent in caller branch', async () => {
    const h = await createInquiriesPipelineHarness();
    h.readRepo.findById.mockResolvedValue(null);
    await expect(h.queryService.findInquiryByIdOrThrow(HARNESS_INQUIRY_ID)).rejects.toThrow(
      InquiryNotFoundException,
    );
  });

  it('converts lead atomically using minor-unit plan pricing and balanced ledger write', async () => {
    const h = await createInquiriesPipelineHarness();
    const [inquiry] = buildSeededInquiries();
    h.writeRepo.lockActiveById.mockResolvedValue(inquiry!);
    h.readRepo.findActivePlanById.mockResolvedValue({
      id: HARNESS_PLAN_ID,
      name: 'Gold Monthly',
      price_minor: 300000,
      price_1_month_minor: 300000,
      price_3_month_minor: 800000,
      price_6_month_minor: 1500000,
      price_12_month_minor: 2800000,
      price_custom_minor: null,
      currency: 'INR',
    });
    h.conversionRepo.insertMember.mockResolvedValue('12121212-1212-4121-8121-121212121212');
    h.conversionRepo.insertSubscription.mockResolvedValue('34343434-3434-4343-8343-343434343434');
    h.conversionRepo.insertPaymentAndBalancedLedger.mockResolvedValue('56565656-5656-4565-8565-565656565656');

    const result = await h.orchestrator.convertLead(
      ACTOR,
      HARNESS_INQUIRY_ID,
      {
        name: 'Rahul Sharma',
        phone: '+919876543210',
        gender: InquiryLeadGender.MALE,
        billingCycle: InquiryBillingCycle.ONE_MONTH,
        planId: HARNESS_PLAN_ID,
        joinDate: '2026-12-26',
        paidAmountMinor: 100000,
        currency: 'INR',
        paymentMethod: InquiryPaymentMethod.UPI,
        aadhaar: '123456789012',
      },
      IDEM_KEY,
    );

    expect(result.statusCode).toBe(HttpStatus.CREATED);
    expect(result.body.data.memberId).toBe('12121212-1212-4121-8121-121212121212');
    expect(h.conversionRepo.insertMember).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ cachedPaidMinor: 100000, cachedDueMinor: 200000, currency: 'INR' }),
    );
    expect(h.conversionRepo.insertPaymentAndBalancedLedger).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ amountMinor: 100000, method: InquiryPaymentMethod.UPI }),
    );
    expect(h.writeRepo.markConvertedById).toHaveBeenCalled();
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();
  });

  it('rejects duplicate conversion, missing plan price, and overpayment', async () => {
    const h = await createInquiriesPipelineHarness();
    const [inquiry] = buildSeededInquiries();

    h.writeRepo.lockActiveById.mockResolvedValue({ ...inquiry!, status: InquiryStatus.CONVERTED });
    await expect(
      h.orchestrator.convertLead(
        ACTOR,
        HARNESS_INQUIRY_ID,
        {
          name: 'Rahul Sharma',
          phone: '+919876543210',
          gender: InquiryLeadGender.MALE,
          billingCycle: InquiryBillingCycle.ONE_MONTH,
          planId: HARNESS_PLAN_ID,
          joinDate: '2026-12-26',
        },
        IDEM_KEY,
      ),
    ).rejects.toThrow(InquiryAlreadyConvertedException);

    h.writeRepo.lockActiveById.mockResolvedValue(inquiry!);
    h.readRepo.findActivePlanById.mockResolvedValue({
      id: HARNESS_PLAN_ID,
      name: 'Zero Price Plan',
      price_minor: 0,
      price_1_month_minor: 0,
      price_3_month_minor: 0,
      price_6_month_minor: 0,
      price_12_month_minor: 0,
      price_custom_minor: null,
      currency: 'INR',
    });
    await expect(
      h.orchestrator.convertLead(
        ACTOR,
        HARNESS_INQUIRY_ID,
        {
          name: 'Rahul Sharma',
          phone: '+919876543210',
          gender: InquiryLeadGender.MALE,
          billingCycle: InquiryBillingCycle.ONE_MONTH,
          planId: HARNESS_PLAN_ID,
          joinDate: '2026-12-26',
        },
        IDEM_KEY,
      ),
    ).rejects.toThrow(InquiryPlanPriceMissingException);

    h.readRepo.findActivePlanById.mockResolvedValue({
      id: HARNESS_PLAN_ID,
      name: 'Gold Monthly',
      price_minor: 300000,
      price_1_month_minor: 300000,
      price_3_month_minor: 800000,
      price_6_month_minor: 1500000,
      price_12_month_minor: 2800000,
      price_custom_minor: null,
      currency: 'INR',
    });
    await expect(
      h.orchestrator.convertLead(
        ACTOR,
        HARNESS_INQUIRY_ID,
        {
          name: 'Rahul Sharma',
          phone: '+919876543210',
          gender: InquiryLeadGender.MALE,
          billingCycle: InquiryBillingCycle.ONE_MONTH,
          planId: HARNESS_PLAN_ID,
          joinDate: '2026-12-26',
          paidAmountMinor: 500000,
        },
        IDEM_KEY,
      ),
    ).rejects.toThrow(InquiryInvalidConversionException);
  });

  it('rejects impossible civil dates in list/stats queries and escapes ILIKE + applies tenant TZ in read repo', async () => {
    const h = await createInquiriesPipelineHarness();
    await expect(
      h.queryService.findAllInquiries({ page: 1, limit: 10, format: 'json', startDate: '2026-02-31' }),
    ).rejects.toThrow(InquiryInvalidDateRangeException);
    await expect(
      h.queryService.fetchStats({ format: 'json', endDate: '2026-02-31' }),
    ).rejects.toThrow(InquiryInvalidDateRangeException);

    const executedSql: Array<{ sql: string; params?: unknown[] }> = [];
    const findOne = jest.fn().mockResolvedValue(null);
    const runner = {
      connect: jest.fn().mockResolvedValue(undefined),
      query: jest.fn(async (sql: string, params?: unknown[]) => {
        executedSql.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      }),
      manager: { getRepository: () => ({ findOne }) },
      release: jest.fn().mockResolvedValue(undefined),
    };
    const dbManager = {
      getCurrentTenantDataSource: jest.fn().mockResolvedValue({ createQueryRunner: () => runner }),
    } as unknown as TenantDataSourceManagerService;

    const repo = new ManagerInquiriesPipelineReadRepository(dbManager);
    const listRes = await repo.findPaginated({
      gymId: HARNESS_GYM_ID,
      branchId: HARNESS_BRANCH_ID,
      search: '100%_lead\\x',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      sortKey: 'createdAt',
      sortDir: 'desc',
      page: 1,
      limit: 10,
      timezone: 'Asia/Kolkata',
    });
    expect(listRes).toEqual({ entities: [], total: 0 });
    const countCall = executedSql.find((entry) => entry.sql.includes('COUNT(*)'));
    expect(countCall?.sql).toContain(`ESCAPE '\\'`);
    expect(countCall?.sql).toMatch(/AT TIME ZONE \$\d+/);
    expect(countCall?.sql).not.toContain(`AT TIME ZONE 'UTC'`);
    expect(countCall?.params).toContain('%100\\%\\_lead\\\\x%');
    expect(countCall?.params).toContain('Asia/Kolkata');

    // Regression (BUG-0180): no unused timezone bind parameter when startDate/endDate are absent
    executedSql.length = 0;
    await repo.findPaginated({
      gymId: HARNESS_GYM_ID,
      branchId: HARNESS_BRANCH_ID,
      sortKey: 'createdAt',
      sortDir: 'desc',
      page: 1,
      limit: 10,
      timezone: 'Asia/Kolkata',
    });
    const noDateCount = executedSql.find((entry) => entry.sql.includes('COUNT(*)'));
    expect(noDateCount?.params).toEqual([HARNESS_GYM_ID, HARNESS_BRANCH_ID]);

    executedSql.length = 0;
    await repo.getStats(HARNESS_GYM_ID, HARNESS_BRANCH_ID, undefined, undefined, 'Asia/Kolkata');
    const noDateStats = executedSql.find((entry) => entry.sql.includes('new_count'));
    expect(noDateStats?.params).toEqual([HARNESS_GYM_ID, HARNESS_BRANCH_ID]);

    expect(await repo.findById(HARNESS_GYM_ID, HARNESS_BRANCH_ID, HARNESS_INQUIRY_ID)).toBeNull();
    expect(runner.release).toHaveBeenCalledTimes(4);
  });

  it('blocks lead conversion with 409 INQUIRIES.QUOTA.EXCEEDED when member_limit is reached (CMP-010 / BUG-0283)', async () => {
    const h = await createInquiriesPipelineHarness();
    const [inquiry] = buildSeededInquiries();
    h.writeRepo.lockActiveById.mockResolvedValue(inquiry!);
    h.readRepo.findActivePlanById.mockResolvedValue({
      id: HARNESS_PLAN_ID,
      name: 'Gold Monthly',
      price_minor: 300000,
      price_1_month_minor: 300000,
      price_3_month_minor: 800000,
      price_6_month_minor: 1500000,
      price_12_month_minor: 2800000,
      price_custom_minor: null,
      currency: 'INR',
    });
    const masterQuery = jest.fn(async (sql: string) => {
      if (sql.includes('platform_saas_subscriptions')) return [{ member_limit: 10 }];
      return [];
    });
    const tenantQuery = jest.fn(async (sql: string) => {
      if (sql.includes('COUNT(*)::int AS "c" FROM "members"')) return [{ c: 10 }];
      return [];
    });
    const uow = {
      execute: jest.fn(async (_ds: unknown, work: (s: unknown) => Promise<unknown>) =>
        work({ manager: { query: tenantQuery }, onAfterCommit: jest.fn() }),
      ),
    };
    const orch = new ManagerInquiriesPipelineOrchestratorService(
      { getGymId: () => HARNESS_GYM_ID, getBranchId: () => HARNESS_BRANCH_ID, getRequestId: () => 'req-1' } as never,
      { getCurrentTenantDataSource: async () => ({}) } as never,
      uow as never,
      { executeOnce: async (_o: unknown, fn: () => Promise<unknown>) => ({ ...(await fn() as object), replayed: false }) } as never,
      { buildKey: () => 'k', delMany: async () => undefined, set: async () => undefined } as never,
      { encrypt: (v: string) => `enc:${v}` } as never,
      h.readRepo as never,
      h.writeRepo as never,
      h.conversionRepo as never,
      { getDataSource: async () => ({ query: masterQuery }) } as never,
    );

    await expect(
      orch.convertLead(
        ACTOR,
        HARNESS_INQUIRY_ID,
        {
          name: 'Quota Blocked',
          phone: '+919876543211',
          gender: InquiryLeadGender.MALE,
          billingCycle: InquiryBillingCycle.ONE_MONTH,
          planId: HARNESS_PLAN_ID,
          joinDate: '2026-12-26',
        },
        IDEM_KEY,
      ),
    ).rejects.toMatchObject({
      status: HttpStatus.CONFLICT,
      response: expect.objectContaining({ errorCode: 'INQUIRIES.QUOTA.EXCEEDED' }),
    });
    expect(h.conversionRepo.insertMember).not.toHaveBeenCalled();
  });
});
