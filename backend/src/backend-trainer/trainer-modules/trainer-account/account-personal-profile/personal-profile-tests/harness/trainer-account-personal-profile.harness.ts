// RESPONSIBILITY: Standalone NestJS testing harness for offline account-personal-profile verification without host monolith boot (Rule 19 §20, Gate 8).
// FLOW: Unit specs -> createTrainerPersonalProfileTestHarness() -> isolated TestingModule with stubbed core contracts.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { TrainerAccountPersonalProfileReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-repositories/trainer-account-personal-profile-read.repository';
import { TrainerAccountPersonalProfileWriteRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-repositories/trainer-account-personal-profile-write.repository';
import { TrainerAccountPersonalProfileOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-services/trainer-account-personal-profile-orchestrator.service';
import { TrainerAccountPersonalProfileQueryService } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-services/trainer-account-personal-profile-query.service';
import { HARNESS_IDS } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-tests/harness/trainer-account-personal-profile.seed';

import type { TestingModule } from '@nestjs/testing';

/** Built harness handle exposing services and deterministic mock dependencies. */
export interface TrainerPersonalProfileHarness {
  readonly moduleRef: TestingModule;
  readonly queryService: TrainerAccountPersonalProfileQueryService;
  readonly orchestrator: TrainerAccountPersonalProfileOrchestratorService;
  readonly readRepo: jest.Mocked<TrainerAccountPersonalProfileReadRepository>;
  readonly writeRepo: jest.Mocked<TrainerAccountPersonalProfileWriteRepository>;
  readonly encryption: jest.Mocked<AesEncryptionService>;
  readonly idempotency: jest.Mocked<IdempotencyService>;
  readonly tenantContext: jest.Mocked<TenantContextService>;
}

/** Instantiates a self-contained TestingModule wired with mocked platform contracts (zero SQLite, zero host DB). */
export async function createTrainerPersonalProfileTestHarness(): Promise<TrainerPersonalProfileHarness> {
  const readRepo: jest.Mocked<TrainerAccountPersonalProfileReadRepository> = {
    findByUserId: jest.fn(),
    findByUserIdOrThrow: jest.fn(),
    findActiveMasterIdentity: jest.fn(),
  } as unknown as jest.Mocked<TrainerAccountPersonalProfileReadRepository>;

  const writeRepo: jest.Mocked<TrainerAccountPersonalProfileWriteRepository> = {
    lockStaffRowOrThrow: jest.fn(),
    applyProfileUpdate: jest.fn(),
  } as unknown as jest.Mocked<TrainerAccountPersonalProfileWriteRepository>;

  const encryption: jest.Mocked<AesEncryptionService> = {
    encrypt: jest.fn((plain: string) => `enc:${plain}`),
    decrypt: jest.fn((cipher: string) => cipher.replace(/^enc:/, '')),
  } as unknown as jest.Mocked<AesEncryptionService>;

  const idempotency: jest.Mocked<IdempotencyService> = {
    executeOnce: jest.fn(async (_input, action) => ({
      replayed: false,
      ...(await action()),
    })),
  } as unknown as jest.Mocked<IdempotencyService>;

  const tenantContext: jest.Mocked<TenantContextService> = {
    getGymId: jest.fn(() => HARNESS_IDS.GYM_A),
    getBranchId: jest.fn(() => HARNESS_IDS.BRANCH_A),
    getTenantScope: jest.fn(() => ({ gymId: HARNESS_IDS.GYM_A, branchId: HARNESS_IDS.BRANCH_A })),
    getRequestId: jest.fn(() => HARNESS_IDS.REQUEST_ID),
  } as unknown as jest.Mocked<TenantContextService>;

  const moduleRef = await Test.createTestingModule({
    providers: [
      TrainerAccountPersonalProfileQueryService,
      TrainerAccountPersonalProfileOrchestratorService,
      { provide: TrainerAccountPersonalProfileReadRepository, useValue: readRepo },
      { provide: TrainerAccountPersonalProfileWriteRepository, useValue: writeRepo },
      { provide: AesEncryptionService, useValue: encryption },
      { provide: IdempotencyService, useValue: idempotency },
      { provide: TenantContextService, useValue: tenantContext },
      { provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn(async () => ({})) } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn(async () => ({})) } },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown; onAfterCommit: () => void }) => Promise<unknown>) =>
            work({ manager: {}, onAfterCommit: () => undefined }),
          ),
        },
      },
    ],
  }).compile();

  return {
    moduleRef,
    queryService: moduleRef.get(TrainerAccountPersonalProfileQueryService),
    orchestrator: moduleRef.get(TrainerAccountPersonalProfileOrchestratorService),
    readRepo,
    writeRepo,
    encryption,
    idempotency,
    tenantContext,
  };
}
