// RESPONSIBILITY: Standalone NestJS testing harness for landing-contact offline execution (Gate 8 & Sec 20).
// FLOW: Jest tests -> createLandingContactTestHarness() -> isolated in-memory mocks.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { PublicLandingContactCommandController } from '@/backend-public/public-modules/public-landing/landing-contact/contact-controllers/public-landing-contact-command.controller';
import { PublicLandingContactReadRepository } from '@/backend-public/public-modules/public-landing/landing-contact/contact-repositories/public-landing-contact-read.repository';
import { PublicLandingContactWriteRepository } from '@/backend-public/public-modules/public-landing/landing-contact/contact-repositories/public-landing-contact-write.repository';
import { PublicLandingContactOrchestratorService } from '@/backend-public/public-modules/public-landing/landing-contact/contact-services/public-landing-contact-orchestrator.service';

/** Builds an isolated TestingModule for landing-contact without live PostgreSQL or Redis. */
export async function createLandingContactTestHarness(overrides: {
  writeRepo: Partial<PublicLandingContactWriteRepository>;
  readRepo?: Partial<PublicLandingContactReadRepository>;
  idempotency?: Partial<IdempotencyService>;
  unitOfWork?: Partial<UnitOfWorkService>;
  masterDb?: Partial<MasterDataSourceProvider>;
  tenantContext?: Partial<TenantContextService>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [PublicLandingContactCommandController],
    providers: [
      PublicLandingContactOrchestratorService,
      { provide: PublicLandingContactWriteRepository, useValue: overrides.writeRepo },
      { provide: PublicLandingContactReadRepository, useValue: overrides.readRepo ?? {} },
      {
        provide: IdempotencyService,
        useValue: overrides.idempotency ?? {
          executeOnce: async (_input: unknown, fn: () => Promise<unknown>) => ({
            replayed: false,
            ...((await fn()) as { statusCode: number; body: Record<string, unknown> }),
          }),
        },
      },
      {
        provide: UnitOfWorkService,
        useValue: overrides.unitOfWork ?? {
          execute: async (
            _ds: unknown,
            fn: (s: { manager: object; onAfterCommit: () => void }) => Promise<unknown>,
          ) => fn({ manager: {}, onAfterCommit: () => undefined }),
        },
      },
      {
        provide: MasterDataSourceProvider,
        useValue: overrides.masterDb ?? { getDataSource: async () => ({}) },
      },
      {
        provide: TenantContextService,
        useValue: overrides.tenantContext ?? {
          getRequestId: () => '550e8400-e29b-41d4-a716-446655440098',
        },
      },
    ],
  }).compile();
}
