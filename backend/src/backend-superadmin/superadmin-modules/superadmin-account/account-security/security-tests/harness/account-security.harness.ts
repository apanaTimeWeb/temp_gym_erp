// RESPONSIBILITY: Standalone NestJS testing harness for account-security offline execution (Gate 8 & Sec 20).
// FLOW: Jest specs -> createAccountSecurityTestHarness() -> isolated mocks without live PostgreSQL/Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminAccountSecurityCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-controllers/superadmin-account-security-command.controller';
import { SuperadminAccountSecurityQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-controllers/superadmin-account-security-query.controller';
import { SuperadminAccountSecurityReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-repositories/superadmin-account-security-read.repository';
import { SuperadminAccountSecurityWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-repositories/superadmin-account-security-write.repository';
import { SuperadminAccountSecurityCryptoService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-services/superadmin-account-security-crypto.service';
import { SuperadminAccountSecurityOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-services/superadmin-account-security-orchestrator.service';

/** Builds an isolated TestingModule for account-security without PostgreSQL or Redis. */
export async function createAccountSecurityTestHarness(overrides: {
  readRepo: Partial<SuperadminAccountSecurityReadRepository>;
  writeRepo: Partial<SuperadminAccountSecurityWriteRepository>;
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
      SuperadminAccountSecurityQueryController,
      SuperadminAccountSecurityCommandController,
    ],
    providers: [
      SuperadminAccountSecurityOrchestratorService,
      SuperadminAccountSecurityCryptoService,
      { provide: SuperadminAccountSecurityReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminAccountSecurityWriteRepository, useValue: overrides.writeRepo },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655440979',
        },
      },
    ],
  }).compile();
}
