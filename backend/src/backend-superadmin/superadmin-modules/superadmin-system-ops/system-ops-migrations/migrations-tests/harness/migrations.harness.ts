// RESPONSIBILITY: Standalone NestJS testing harness for system-ops-migrations offline specs (Gate 8).
// FLOW: Jest specs -> createMigrationsTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminMigrationsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-controllers/superadmin-migrations-command.controller';
import { SuperadminMigrationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-controllers/superadmin-migrations-query.controller';
import { SuperadminMigrationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/superadmin-migrations-read.repository';
import { SuperadminMigrationsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/superadmin-migrations-write.repository';
import { SuperadminMigrationsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-services/superadmin-migrations-orchestrator.service';
import { SuperadminMigrationsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-services/superadmin-migrations-query.service';

/** Compiles system-ops-migrations TestingModule with deterministic stubs. */
export async function createMigrationsTestHarness(overrides: {
  readRepo: Partial<SuperadminMigrationsReadRepository>;
  writeRepo: Partial<SuperadminMigrationsWriteRepository>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [SuperadminMigrationsQueryController, SuperadminMigrationsCommandController],
    providers: [
      SuperadminMigrationsQueryService,
      SuperadminMigrationsOrchestratorService,
      { provide: SuperadminMigrationsReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminMigrationsWriteRepository, useValue: overrides.writeRepo },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655443199',
          requireActor: () => ({
            userId: '99000000-0000-4000-8000-000000003181',
            role: UserRole.SUPERADMIN,
          }),
        },
      },
    ],
  }).compile();
}
