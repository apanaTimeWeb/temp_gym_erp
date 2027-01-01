// RESPONSIBILITY: Standalone NestJS testing harness for gyms-directory offline tests (Gate 8).
// FLOW: Jest specs -> createGymsDirectoryTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { AppConfigService } from '@/core/config/app-config.service';
import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminGymsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-controllers/superadmin-gyms-command.controller';
import { SuperadminGymsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-controllers/superadmin-gyms-query.controller';
import { SuperadminGymsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-read.repository';
import { SuperadminGymsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-write.repository';
import { SuperadminGymImpersonationService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gym-impersonation.service';
import { SuperadminGymsLifecycleService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-lifecycle.service';
import { SuperadminGymsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-orchestrator.service';

/** Compiles gyms-directory TestingModule with deterministic stubs. */
export async function createGymsDirectoryTestHarness(overrides: {
  readRepo: Partial<SuperadminGymsReadRepository>;
  writeRepo: Partial<SuperadminGymsWriteRepository>;
  encryption?: Partial<AesEncryptionService>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [SuperadminGymsQueryController, SuperadminGymsCommandController],
    providers: [
      SuperadminGymsLifecycleService,
      SuperadminGymsOrchestratorService,
      { provide: SuperadminGymImpersonationService, useValue: { startImpersonation: jest.fn() } },
      { provide: AppConfigService, useValue: { get: (k: string) => (k === 'NODE_ENV' ? 'test' : 'test-secret') } },
      { provide: SuperadminGymsReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminGymsWriteRepository, useValue: overrides.writeRepo },
      {
        provide: AesEncryptionService,
        useValue: overrides.encryption ?? { encrypt: (v: string) => `v1:enc:${v}` },
      },
      { provide: MasterDataSourceProvider, useValue: { getDataSource: async () => ({}) } },
      {
        provide: IdempotencyService,
        useValue: {
          executeOnce: async (_input: unknown, fn: () => Promise<unknown>) => ({
            replayed: false,
            ...((await fn()) as { statusCode: number; body: Record<string, unknown> }),
          }),
        },
      },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: async (
            _ds: unknown,
            fn: (s: { manager: object; onAfterCommit: () => void }) => Promise<unknown>,
          ) => fn({ manager: {}, onAfterCommit: () => undefined }),
        },
      },
      {
        provide: TenantContextService,
        useValue: {
          getRequestId: () => '550e8400-e29b-41d4-a716-446655440599',
          requireActor: () => ({ userId: 'sa-1', role: UserRole.SUPERADMIN }),
        },
      },
    ],
  }).compile();
}
