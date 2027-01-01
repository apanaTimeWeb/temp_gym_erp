// RESPONSIBILITY: Standalone NestJS testing harness for white-labeling-settings offline specs (Gate 8).
// FLOW: Jest specs -> createWhiteLabelTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminWhiteLabelCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-controllers/superadmin-white-labeling-settings-command.controller';
import { SuperadminWhiteLabelQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-controllers/superadmin-white-labeling-settings-query.controller';
import { SuperadminWhiteLabelReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-repositories/superadmin-white-labeling-settings-read.repository';
import { SuperadminWhiteLabelWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-repositories/superadmin-white-labeling-settings-write.repository';
import { SuperadminWhiteLabelOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-services/superadmin-white-labeling-settings-orchestrator.service';
import { SuperadminWhiteLabelQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-services/superadmin-white-labeling-settings-query.service';

/** Compiles white-labeling-settings TestingModule with deterministic stubs. */
export async function createWhiteLabelTestHarness(overrides: {
  readRepo: Partial<SuperadminWhiteLabelReadRepository>;
  writeRepo: Partial<SuperadminWhiteLabelWriteRepository>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [SuperadminWhiteLabelQueryController, SuperadminWhiteLabelCommandController],
    providers: [
      SuperadminWhiteLabelQueryService,
      SuperadminWhiteLabelOrchestratorService,
      { provide: SuperadminWhiteLabelReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminWhiteLabelWriteRepository, useValue: overrides.writeRepo },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655442599',
          requireActor: () => ({ userId: 'sa-25', role: UserRole.SUPERADMIN }),
        },
      },
    ],
  }).compile();
}
