// RESPONSIBILITY: Standalone NestJS testing harness for auth-login offline execution (Gate 8 & Sec 20).
// FLOW: Jest specs -> createAuthLoginTestHarness() -> isolated mocks without PostgreSQL/Redis.

import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';

import { AppConfigService } from '@/core/config/app-config.service';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { AuthLoginCommandController } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-controllers/auth-login-command.controller';
import { AuthLoginReadRepository } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-login-read.repository';
import { AuthLoginWriteRepository } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-login-write.repository';
import { AuthLoginCryptoService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-crypto.service';
import { AuthLoginLockoutService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-lockout.service';
import { AuthLoginOrchestratorService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-orchestrator.service';

const CONFIG_VALUES: Record<string, string | number> = {
  JWT_ACCESS_SECRET: 'test-access-secret-value-at-least-32-chars',
  JWT_REFRESH_SECRET: 'test-refresh-secret-value-at-least-32-chars',
  JWT_ACCESS_EXPIRES_SECONDS: 900,
  JWT_REFRESH_EXPIRES_SECONDS: 604800,
  AUTH_MAX_FAILED_LOGIN_ATTEMPTS: 5,
  AUTH_LOCKOUT_DURATION_SECONDS: 900,
};

/** Builds an isolated TestingModule for auth-login without live PostgreSQL or Redis. */
export async function createAuthLoginTestHarness(overrides: {
  readRepo: Partial<AuthLoginReadRepository>;
  writeRepo: Partial<AuthLoginWriteRepository>;
  lockoutService: Partial<AuthLoginLockoutService>;
  idempotency?: Partial<IdempotencyService>;
}): Promise<TestingModule> {
  const defaultIdempotency: Partial<IdempotencyService> = {
    executeOnce: async (_input, action) => {
      const res = await action();
      return { replayed: false, statusCode: res.statusCode, body: res.body };
    },
  };

  return Test.createTestingModule({
    controllers: [AuthLoginCommandController],
    providers: [
      AuthLoginOrchestratorService,
      AuthLoginCryptoService,
      { provide: JwtService, useValue: new JwtService() },
      {
        provide: AppConfigService,
        useValue: { get: (key: string) => CONFIG_VALUES[key] },
      },
      {
        provide: AuthLoginReadRepository,
        useValue: {
          isTenantGymActive: async () => true,
          ...overrides.readRepo,
        },
      },
      { provide: AuthLoginWriteRepository, useValue: overrides.writeRepo },
      { provide: AuthLoginLockoutService, useValue: overrides.lockoutService },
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
        useValue: { getRequestId: () => '550e8400-e29b-41d4-a716-446655440199' },
      },
    ],
  }).compile();
}
