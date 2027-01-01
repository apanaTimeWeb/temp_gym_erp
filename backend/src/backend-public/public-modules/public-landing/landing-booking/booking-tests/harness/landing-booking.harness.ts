// RESPONSIBILITY: Standalone NestJS testing harness for landing-booking offline execution (Gate 8 & Sec 20).
// FLOW: Jest tests -> createLandingBookingTestHarness() -> isolated in-memory mocks without host monolith.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { PublicLandingBookingCommandController } from '@/backend-public/public-modules/public-landing/landing-booking/booking-controllers/public-landing-booking-command.controller';
import { PublicLandingBookingReadRepository } from '@/backend-public/public-modules/public-landing/landing-booking/booking-repositories/public-landing-booking-read.repository';
import { PublicLandingBookingWriteRepository } from '@/backend-public/public-modules/public-landing/landing-booking/booking-repositories/public-landing-booking-write.repository';
import { PublicLandingBookingOrchestratorService } from '@/backend-public/public-modules/public-landing/landing-booking/booking-services/public-landing-booking-orchestrator.service';

/**
 * Builds an isolated TestingModule for landing-booking without live PostgreSQL or Redis.
 */
export async function createLandingBookingTestHarness(overrides: {
  writeRepo: Partial<PublicLandingBookingWriteRepository>;
  readRepo?: Partial<PublicLandingBookingReadRepository>;
  idempotency?: Partial<IdempotencyService>;
  unitOfWork?: Partial<UnitOfWorkService>;
  masterDb?: Partial<MasterDataSourceProvider>;
  tenantContext?: Partial<TenantContextService>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [PublicLandingBookingCommandController],
    providers: [
      PublicLandingBookingOrchestratorService,
      { provide: PublicLandingBookingWriteRepository, useValue: overrides.writeRepo },
      { provide: PublicLandingBookingReadRepository, useValue: overrides.readRepo ?? {} },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655440099',
        },
      },
    ],
  }).compile();
}
