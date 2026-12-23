// RESPONSIBILITY: Standalone NestJS testing harness for integrations-management offline tests (Gate 8).
// FLOW: Jest specs -> createIntegrationsManagementTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminIntegrationsManagementCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-controllers/superadmin-integrations-management-command.controller';
import { SuperadminIntegrationsManagementQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-controllers/superadmin-integrations-management-query.controller';
import { SuperadminIntegrationsManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/superadmin-integrations-management-read.repository';
import { SuperadminIntegrationsManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-repositories/superadmin-integrations-management-write.repository';
import { SuperadminIntegrationsManagementOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-services/superadmin-integrations-management-orchestrator.service';
import { SuperadminIntegrationsManagementQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-services/superadmin-integrations-management-query.service';

/** Compiles integrations-management TestingModule with deterministic stubs. */
export async function createIntegrationsManagementTestHarness(overrides: {
  readRepo: Partial<SuperadminIntegrationsManagementReadRepository>;
  writeRepo: Partial<SuperadminIntegrationsManagementWriteRepository>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [
      SuperadminIntegrationsManagementQueryController,
      SuperadminIntegrationsManagementCommandController,
    ],
    providers: [
      SuperadminIntegrationsManagementQueryService,
      SuperadminIntegrationsManagementOrchestratorService,
      { provide: SuperadminIntegrationsManagementReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminIntegrationsManagementWriteRepository, useValue: overrides.writeRepo },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655442299',
          requireActor: () => ({ userId: 'sa-22', role: UserRole.SUPERADMIN }),
        },
      },
    ],
  }).compile();
}
