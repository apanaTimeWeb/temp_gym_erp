// RESPONSIBILITY: Standalone NestJS testing harness for support-tickets-management offline specs (Gate 8).
// FLOW: Jest specs -> createSupportTicketsTestHarness() -> isolated mocks without live DB or Redis.

import { Test, type TestingModule } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SuperadminSupportTicketsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-controllers/superadmin-support-tickets-command.controller';
import { SuperadminSupportTicketsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-controllers/superadmin-support-tickets-query.controller';
import { SuperadminSupportTicketsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/superadmin-support-tickets-read.repository';
import { SuperadminSupportTicketsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-repositories/superadmin-support-tickets-write.repository';
import { SuperadminSupportTicketsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-services/superadmin-support-tickets-orchestrator.service';
import { SuperadminSupportTicketsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-services/superadmin-support-tickets-query.service';

/** Compiles support-tickets-management TestingModule with deterministic stubs. */
export async function createSupportTicketsTestHarness(overrides: {
  readRepo: Partial<SuperadminSupportTicketsReadRepository>;
  writeRepo: Partial<SuperadminSupportTicketsWriteRepository>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [
      SuperadminSupportTicketsQueryController,
      SuperadminSupportTicketsCommandController,
    ],
    providers: [
      SuperadminSupportTicketsQueryService,
      SuperadminSupportTicketsOrchestratorService,
      { provide: SuperadminSupportTicketsReadRepository, useValue: overrides.readRepo },
      { provide: SuperadminSupportTicketsWriteRepository, useValue: overrides.writeRepo },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655442699',
          requireActor: () => ({
            userId: '99000000-0000-4000-8000-000000002681',
            role: UserRole.SUPERADMIN,
          }),
        },
      },
    ],
  }).compile();
}
