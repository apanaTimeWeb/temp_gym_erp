// RESPONSIBILITY: Standalone NestJS testing harness for team-management offline tests (Gate 8).
// FLOW: Jest specs -> createTeamManagementTestHarness().

import { Test, type TestingModule } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminTeamController } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-controllers/superadmin-team.controller';
import { SuperadminTeamReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/superadmin-team-read.repository';
import { SuperadminTeamWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-repositories/superadmin-team-write.repository';
import { SuperadminTeamOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-services/superadmin-team-orchestrator.service';

/** Compiles team-management TestingModule offline with mocked dependencies. */
export async function createTeamManagementTestHarness(overrides: {
  readRepo: Partial<SuperadminTeamReadRepository>;
  writeRepo: Partial<SuperadminTeamWriteRepository>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [SuperadminTeamController],
    providers: [
      SuperadminTeamOrchestratorService,
      { provide: SuperadminTeamReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminTeamWriteRepository, useValue: overrides.writeRepo },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655440799',
          requireActor: () => ({ userId: 'sa-1', role: UserRole.SUPERADMIN }),
        },
      },
    ],
  }).compile();
}
