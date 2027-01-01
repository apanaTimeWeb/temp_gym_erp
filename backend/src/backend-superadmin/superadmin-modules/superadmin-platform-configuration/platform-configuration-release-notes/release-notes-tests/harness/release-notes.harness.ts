// RESPONSIBILITY: Standalone NestJS testing harness for release-notes offline tests (Gate 8).
// FLOW: Jest specs -> createReleaseNotesTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminReleaseNotesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-controllers/superadmin-release-notes-command.controller';
import { SuperadminReleaseNotesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-controllers/superadmin-release-notes-query.controller';
import { SuperadminReleaseNotesReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-repositories/superadmin-release-notes-read.repository';
import { SuperadminReleaseNotesWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-repositories/superadmin-release-notes-write.repository';
import { SuperadminReleaseNotesOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-services/superadmin-release-notes-orchestrator.service';
import { SuperadminReleaseNotesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-services/superadmin-release-notes-query.service';

/** Compiles release-notes TestingModule with deterministic stubs. */
export async function createReleaseNotesTestHarness(overrides: {
  readRepo: Partial<SuperadminReleaseNotesReadRepository>;
  writeRepo: Partial<SuperadminReleaseNotesWriteRepository>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [SuperadminReleaseNotesQueryController, SuperadminReleaseNotesCommandController],
    providers: [
      SuperadminReleaseNotesQueryService,
      SuperadminReleaseNotesOrchestratorService,
      { provide: SuperadminReleaseNotesReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminReleaseNotesWriteRepository, useValue: overrides.writeRepo },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655442399',
          requireActor: () => ({ userId: 'sa-23', role: UserRole.SUPERADMIN }),
        },
      },
    ],
  }).compile();
}
