// RESPONSIBILITY: Standalone NestJS testing harness for features-management offline tests (Gate 8).
// FLOW: Jest specs -> createFeaturesManagementTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminFeaturesManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-controllers/superadmin-features-management-command.controller';
import { SuperadminFeaturesManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-controllers/superadmin-features-management-query.controller';
import { SuperadminFeaturesManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-repositories/superadmin-features-management-read.repository';
import { SuperadminFeaturesManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-repositories/superadmin-features-management-write.repository';
import { SuperadminFeaturesManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-services/superadmin-features-management-orchestrator.service';
import { SuperadminFeaturesManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-services/superadmin-features-management-query.service';

/** Compiles features-management TestingModule with deterministic stubs. */
export async function createFeaturesManagementTestHarness(overrides: {
  readRepo: Partial<SuperadminFeaturesManagementReadRepository>;
  writeRepo: Partial<SuperadminFeaturesManagementWriteRepository>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [
      SuperadminFeaturesManagementQueryController,
      SuperadminFeaturesManagementCommandController,
    ],
    providers: [
      SuperadminFeaturesManagementQueryService,
      SuperadminFeaturesManagementOrchestratorService,
      { provide: SuperadminFeaturesManagementReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminFeaturesManagementWriteRepository, useValue: overrides.writeRepo },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655442199',
          requireActor: () => ({ userId: 'sa-21', role: UserRole.SUPERADMIN }),
        },
      },
    ],
  }).compile();
}
