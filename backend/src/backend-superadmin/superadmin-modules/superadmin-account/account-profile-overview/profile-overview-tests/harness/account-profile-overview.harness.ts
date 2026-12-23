// RESPONSIBILITY: Standalone NestJS testing harness for account-profile-overview offline execution (Gate 8 & Sec 20).
// FLOW: Jest specs -> createAccountProfileOverviewTestHarness() -> isolated mocks without live PostgreSQL/Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminAccountProfileOverviewCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-controllers/superadmin-account-profile-overview-command.controller';
import { SuperadminAccountProfileOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-controllers/superadmin-account-profile-overview-query.controller';
import { SuperadminAccountProfileOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-repositories/superadmin-account-profile-overview-read.repository';
import { SuperadminAccountProfileOverviewWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-repositories/superadmin-account-profile-overview-write.repository';
import { SuperadminAccountProfileOverviewOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-services/superadmin-account-profile-overview-orchestrator.service';

/** Builds an isolated TestingModule for account-profile-overview without PostgreSQL or Redis. */
export async function createAccountProfileOverviewTestHarness(overrides: {
  readRepo: Partial<SuperadminAccountProfileOverviewReadRepository>;
  writeRepo: Partial<SuperadminAccountProfileOverviewWriteRepository>;
  idempotency?: Partial<IdempotencyService>;
}): Promise<TestingModule> {
  const defaultIdempotency: Partial<IdempotencyService> = {
    executeOnce: async (_input, action) => {
      const res = await action();
      return { replayed: false, statusCode: res.statusCode, body: res.body };
    },
  };

  return Test.createTestingModule({
    controllers: [
      SuperadminAccountProfileOverviewQueryController,
      SuperadminAccountProfileOverviewCommandController,
    ],
    providers: [
      SuperadminAccountProfileOverviewOrchestratorService,
      { provide: SuperadminAccountProfileOverviewReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminAccountProfileOverviewWriteRepository, useValue: overrides.writeRepo },
      { provide: IdempotencyService, useValue: overrides.idempotency ?? defaultIdempotency },
      { provide: MasterDataSourceProvider, useValue: { getDataSource: async () => ({}) } },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655440999',
        },
      },
    ],
  }).compile();
}
