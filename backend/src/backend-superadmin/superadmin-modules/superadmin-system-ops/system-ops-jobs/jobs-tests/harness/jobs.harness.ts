// RESPONSIBILITY: Standalone NestJS testing harness for system-ops-jobs offline specs (Gate 8).
// FLOW: Jest specs -> createJobsTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminJobsBulkCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-bulk-command.controller';
import { SuperadminJobsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-command.controller';
import { SuperadminJobsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-query.controller';
import { SuperadminJobsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-repositories/superadmin-jobs-read.repository';
import { SuperadminJobsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-repositories/superadmin-jobs-write.repository';
import { SuperadminJobsBulkOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-services/superadmin-jobs-bulk-orchestrator.service';
import { SuperadminJobsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-services/superadmin-jobs-orchestrator.service';
import { SuperadminJobsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-services/superadmin-jobs-query.service';

/** Compiles system-ops-jobs TestingModule with deterministic stubs. */
export async function createJobsTestHarness(overrides: {
  readRepo: Partial<SuperadminJobsReadRepository>;
  writeRepo: Partial<SuperadminJobsWriteRepository>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [
      SuperadminJobsQueryController,
      SuperadminJobsBulkCommandController,
      SuperadminJobsCommandController,
    ],
    providers: [
      SuperadminJobsQueryService,
      SuperadminJobsBulkOrchestratorService,
      SuperadminJobsOrchestratorService,
      { provide: SuperadminJobsReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminJobsWriteRepository, useValue: overrides.writeRepo },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655443099',
          requireActor: () => ({
            userId: '99000000-0000-4000-8000-000000003081',
            role: UserRole.SUPERADMIN,
          }),
        },
      },
    ],
  }).compile();
}
