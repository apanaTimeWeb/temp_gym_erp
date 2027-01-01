// RESPONSIBILITY: Standalone NestJS testing harness bootstrapping inquiries-pipeline offline (Gate 8).
// FLOW: Jest test -> createInquiriesPipelineHarness() -> isolated TestingModule with mocked host contracts.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerInquiriesPipelineConversionRepository } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/manager-inquiries-pipeline-conversion.repository';
import { ManagerInquiriesPipelineReadRepository } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/manager-inquiries-pipeline-read.repository';
import { ManagerInquiriesPipelineWriteRepository } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/manager-inquiries-pipeline-write.repository';
import { ManagerInquiriesPipelineOrchestratorService } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-services/manager-inquiries-pipeline-orchestrator.service';
import { ManagerInquiriesPipelineQueryService } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-services/manager-inquiries-pipeline-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-tests/harness/inquiries-pipeline.seed';

export interface InquiriesPipelineHarness {
  readonly moduleRef: TestingModule;
  readonly queryService: ManagerInquiriesPipelineQueryService;
  readonly orchestrator: ManagerInquiriesPipelineOrchestratorService;
  readonly readRepo: jest.Mocked<ManagerInquiriesPipelineReadRepository>;
  readonly writeRepo: jest.Mocked<ManagerInquiriesPipelineWriteRepository>;
  readonly conversionRepo: jest.Mocked<ManagerInquiriesPipelineConversionRepository>;
}

/** Creates an isolated NestJS testing module wired with deterministic host contract mocks. */
export async function createInquiriesPipelineHarness(): Promise<InquiriesPipelineHarness> {
  const readRepo = {
    findPaginated: jest.fn(),
    findById: jest.fn(),
    getStats: jest.fn(),
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    findActivePlans: jest.fn(),
    findActivePlanById: jest.fn(),
  } as unknown as jest.Mocked<ManagerInquiriesPipelineReadRepository>;

  const writeRepo = {
    lockActiveById: jest.fn(),
    insertInquiry: jest.fn(),
    updateInquiryById: jest.fn(),
    markConvertedById: jest.fn(),
    softDeleteById: jest.fn(),
    recordEventAndAudit: jest.fn(),
  } as unknown as jest.Mocked<ManagerInquiriesPipelineWriteRepository>;

  const conversionRepo = {
    insertMember: jest.fn(),
    insertSubscription: jest.fn(),
    insertPaymentAndBalancedLedger: jest.fn(),
  } as unknown as jest.Mocked<ManagerInquiriesPipelineConversionRepository>;

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerInquiriesPipelineQueryService,
      ManagerInquiriesPipelineOrchestratorService,
      { provide: ManagerInquiriesPipelineReadRepository, useValue: readRepo },
      { provide: ManagerInquiriesPipelineWriteRepository, useValue: writeRepo },
      { provide: ManagerInquiriesPipelineConversionRepository, useValue: conversionRepo },
      {
        provide: TenantContextService,
        useValue: {
          getGymId: () => HARNESS_GYM_ID,
          getBranchId: () => HARNESS_BRANCH_ID,
          getRequestId: () => '99999999-9999-4999-8999-999999999999',
        },
      },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown; onAfterCommit: (fn: () => void) => void }) => Promise<unknown>) => {
            const hooks: Array<() => void> = [];
            const res = await work({ manager: { query: jest.fn().mockResolvedValue([]) }, onAfterCommit: (fn) => hooks.push(fn) });
            for (const h of hooks) h();
            return res;
          }),
        },
      },
      {
        provide: IdempotencyService,
        useValue: {
          executeOnce: jest.fn(async (_in: unknown, action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => {
            const r = await action();
            return { replayed: false, ...r };
          }),
        },
      },
      {
        provide: RedisCacheService,
        useValue: {
          buildKey: (ns: string, scope: string, id: string) => `${ns}:${scope}:${id}`,
          get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
          set: jest.fn().mockResolvedValue(undefined),
          delMany: jest.fn().mockResolvedValue(undefined),
        },
      },
      {
        provide: AesEncryptionService,
        useValue: {
          encrypt: jest.fn((v: string) => `v1:enc:${v.slice(-4)}`),
          decrypt: jest.fn((v: string) => v),
        },
      },
    ],
  }).compile();

  return {
    moduleRef,
    queryService: moduleRef.get(ManagerInquiriesPipelineQueryService),
    orchestrator: moduleRef.get(ManagerInquiriesPipelineOrchestratorService),
    readRepo,
    writeRepo,
    conversionRepo,
  };
}
