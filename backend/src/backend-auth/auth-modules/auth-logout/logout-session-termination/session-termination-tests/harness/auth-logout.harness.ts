// RESPONSIBILITY: Standalone NestJS testing harness for logout-session-termination offline tests (Gate 8).
// FLOW: Jest specs -> createAuthLogoutTestHarness() -> isolated mocks without live PostgreSQL/Redis.

import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';

import { AppConfigService } from '@/core/config/app-config.service';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { AuthLogoutCommandController } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-controllers/auth-logout-command.controller';
import { AuthLogoutWriteRepository } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-repositories/auth-logout-write.repository';
import { AuthLogoutOrchestratorService } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-services/auth-logout-orchestrator.service';

export const TEST_LOGOUT_CONFIG: Record<string, string> = {
  JWT_ACCESS_SECRET: 'test-access-secret-value-at-least-32-chars',
  JWT_REFRESH_SECRET: 'test-refresh-secret-value-at-least-32-chars',
};

/** Builds an isolated TestingModule for logout-session-termination. */
export async function createAuthLogoutTestHarness(overrides: {
  writeRepo: Partial<AuthLogoutWriteRepository>;
}): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [AuthLogoutCommandController],
    providers: [
      AuthLogoutOrchestratorService,
      { provide: JwtService, useValue: new JwtService() },
      { provide: AppConfigService, useValue: { get: (key: string) => TEST_LOGOUT_CONFIG[key] } },
      { provide: AuthLogoutWriteRepository, useValue: overrides.writeRepo },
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
        useValue: { getRequestId: () => '550e8400-e29b-41d4-a716-446655440399' },
      },
    ],
  }).compile();
}
