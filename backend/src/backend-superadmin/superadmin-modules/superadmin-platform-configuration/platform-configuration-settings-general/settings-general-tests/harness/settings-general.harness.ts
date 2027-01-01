// RESPONSIBILITY: Standalone NestJS testing harness for settings-general offline tests (Gate 8).
// FLOW: Jest specs -> createSettingsGeneralTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminSettingsGeneralCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-controllers/superadmin-settings-general-command.controller';
import { SuperadminSettingsGeneralQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-controllers/superadmin-settings-general-query.controller';
import { SuperadminSettingsGeneralReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-repositories/superadmin-settings-general-read.repository';
import { SuperadminSettingsGeneralWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-repositories/superadmin-settings-general-write.repository';
import { SuperadminSettingsGeneralOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-services/superadmin-settings-general-orchestrator.service';
import { SuperadminSettingsGeneralQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-services/superadmin-settings-general-query.service';

/** Compiles settings-general TestingModule with deterministic encryption and idempotency stubs. */
export async function createSettingsGeneralTestHarness(overrides: {
  readRepo: Partial<SuperadminSettingsGeneralReadRepository>;
  writeRepo: Partial<SuperadminSettingsGeneralWriteRepository>;
  encrypt?: (plain: string) => string;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [
      SuperadminSettingsGeneralQueryController,
      SuperadminSettingsGeneralCommandController,
    ],
    providers: [
      SuperadminSettingsGeneralQueryService,
      SuperadminSettingsGeneralOrchestratorService,
      { provide: SuperadminSettingsGeneralReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminSettingsGeneralWriteRepository, useValue: overrides.writeRepo },
      { provide: MasterDataSourceProvider, useValue: { getDataSource: async () => ({}) } },
      {
        provide: AesEncryptionService,
        useValue: {
          encrypt:
            overrides.encrypt ??
            ((plain: string) => `v1:mockiv:mocktag:${Buffer.from(plain).toString('base64')}`),
          decrypt: (cipher: string) => cipher,
        },
      },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655442499',
          requireActor: () => ({ userId: 'sa-24', role: UserRole.SUPERADMIN }),
        },
      },
    ],
  }).compile();
}
