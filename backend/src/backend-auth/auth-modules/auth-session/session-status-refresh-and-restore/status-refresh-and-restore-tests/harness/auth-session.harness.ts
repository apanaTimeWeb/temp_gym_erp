// RESPONSIBILITY: Standalone NestJS testing harness for auth-session offline execution (Gate 8 & Sec 20).
// FLOW: Jest specs -> createAuthSessionTestHarness() -> isolated mocks without live DB or Redis.

import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';

import { AppConfigService } from '@/core/config/app-config.service';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { AuthSessionCommandController } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-controllers/auth-session-command.controller';
import { AuthSessionQueryController } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-controllers/auth-session-query.controller';
import { AuthSessionReadRepository } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-session-read.repository';
import { AuthSessionWriteRepository } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-session-write.repository';
import { AuthSessionContextService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-context.service';
import { AuthSessionMfaService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-mfa.service';
import { AuthSessionOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-orchestrator.service';

export const TEST_SESSION_CONFIG: Record<string, string | number> = {
  JWT_ACCESS_SECRET: 'test-access-secret-value-at-least-32-chars',
  JWT_REFRESH_SECRET: 'test-refresh-secret-value-at-least-32-chars',
  JWT_ACCESS_EXPIRES_SECONDS: 900,
  JWT_REFRESH_EXPIRES_SECONDS: 604800,
};

/** Builds an isolated TestingModule for session-status-refresh-and-restore. */
export async function createAuthSessionTestHarness(overrides: {
  readRepo: Partial<AuthSessionReadRepository>;
  writeRepo: Partial<AuthSessionWriteRepository>;
  idempotency?: Partial<IdempotencyService>;
}): Promise<TestingModule> {
  const defaultIdempotency: Partial<IdempotencyService> = {
    executeOnce: async (_input, action) => {
      const res = await action();
      return { replayed: false, statusCode: res.statusCode, body: res.body };
    },
  };

  return Test.createTestingModule({
    controllers: [AuthSessionQueryController, AuthSessionCommandController],
    providers: [
      AuthSessionOrchestratorService,
      {
        provide: AuthSessionContextService,
        useValue: {
          enrichProfileContexts: async <T>(profile: T): Promise<T> => profile,
          switchContext: jest.fn(),
        },
      },
      {
        provide: AuthSessionMfaService,
        useValue: { enroll: jest.fn(), enable: jest.fn(), disable: jest.fn() },
      },
      { provide: JwtService, useValue: new JwtService() },
      { provide: AppConfigService, useValue: { get: (key: string) => TEST_SESSION_CONFIG[key] } },
      {
        provide: AuthSessionReadRepository,
        useValue: {
          isTenantGymActive: async () => true,
          ...overrides.readRepo,
        },
      },
      { provide: AuthSessionWriteRepository, useValue: overrides.writeRepo },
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
          getRequestId: () => '550e8400-e29b-41d4-a716-446655440299',
          getActor: () => ({ userId: '550e8400-e29b-41d4-a716-446655440110' }),
        },
      },
    ],
  }).compile();
}
