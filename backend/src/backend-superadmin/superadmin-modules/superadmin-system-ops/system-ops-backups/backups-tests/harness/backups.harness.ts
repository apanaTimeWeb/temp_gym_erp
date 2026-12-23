// RESPONSIBILITY: Standalone NestJS testing harness for system-ops-backups offline specs (Gate 8).
// FLOW: Jest specs -> createBackupsTestHarness() -> isolated mocks without live DB, Redis, or S3.

import { Test, type TestingModule } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { S3StorageService } from '@/infrastructure/storage/s3-storage.service';

import { SuperadminBackupsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-controllers/superadmin-backups-command.controller';
import { SuperadminBackupsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-controllers/superadmin-backups-query.controller';
import { SuperadminBackupsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/superadmin-backups-read.repository';
import { SuperadminBackupsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/superadmin-backups-write.repository';
import { SuperadminBackupsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-services/superadmin-backups-orchestrator.service';
import { SuperadminBackupsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-services/superadmin-backups-query.service';

/** Compiles system-ops-backups TestingModule with deterministic stubs. */
export async function createBackupsTestHarness(overrides: {
  readRepo: Partial<SuperadminBackupsReadRepository>;
  writeRepo: Partial<SuperadminBackupsWriteRepository>;
  storage?: Partial<S3StorageService>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [SuperadminBackupsQueryController, SuperadminBackupsCommandController],
    providers: [
      SuperadminBackupsQueryService,
      SuperadminBackupsOrchestratorService,
      { provide: SuperadminBackupsReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminBackupsWriteRepository, useValue: overrides.writeRepo },
      {
        provide: S3StorageService,
        useValue: overrides.storage ?? {
          createPresignedDownloadUrl: async (key: string) =>
            `https://s3.example.test/${encodeURIComponent(key)}?X-Amz-Signature=redacted`,
        },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655442799',
          requireActor: () => ({
            userId: '99000000-0000-4000-8000-000000002781',
            role: UserRole.SUPERADMIN,
          }),
        },
      },
    ],
  }).compile();
}
