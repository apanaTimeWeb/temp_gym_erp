// RESPONSIBILITY: Standalone NestJS testing harness for session-ghost-restoration offline tests (Gate 8).
// FLOW: Jest specs -> createAuthGhostTestHarness() -> isolated module with mocked host contracts.

import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';

import { AppConfigService } from '@/core/config/app-config.service';
import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { AuthGhostCommandController } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-controllers/auth-ghost-command.controller';
import { AuthGhostOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-services/auth-ghost-orchestrator.service';

/** Builds an isolated TestingModule for real session-ghost-restoration tests. */
export async function createAuthGhostTestHarness(): Promise<{
  moduleRef: TestingModule;
  queryMock: jest.Mock;
  insertMock: jest.Mock;
  verifyAsyncMock: jest.Mock;
}> {
  const queryMock = jest.fn(async (sql: string) => {
    if (sql.includes('UPDATE "platform_impersonation_sessions"')) {
      return [{ id: '550e8400-e29b-41d4-a716-446655440888', target_gym_id: '550e8400-e29b-41d4-a716-446655440777' }];
    }
    if (sql.includes('FROM "auth_device_sessions"')) {
      return [{ ok: 1 }];
    }
    return [];
  });
  const insertMock = jest.fn().mockResolvedValue({});
  const verifyAsyncMock = jest.fn().mockResolvedValue({
    sub: '550e8400-e29b-41d4-a716-446655440999',
    deviceSessionId: '550e8400-e29b-41d4-a716-446655440123',
  });
  const dataSource = { query: queryMock };
  const manager = {
    query: queryMock,
    getRepository: () => ({ insert: insertMock }),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [AuthGhostCommandController],
    providers: [
      AuthGhostOrchestratorService,
      {
        provide: TenantContextService,
        useValue: {
          getRequestId: () => '550e8400-e29b-41d4-a716-446655440499',
          getGymIdOrUndefined: () => '550e8400-e29b-41d4-a716-446655440777',
          getActorOrUndefined: () => ({
            userId: '550e8400-e29b-41d4-a716-446655440110',
            role: UserRole.ADMIN,
            deviceSessionId: '550e8400-e29b-41d4-a716-446655440222',
            permVersion: 1,
            impersonatedBy: '550e8400-e29b-41d4-a716-446655440999',
          }),
        },
      },
      { provide: MasterDataSourceProvider, useValue: { getDataSource: jest.fn().mockResolvedValue(dataSource) } },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown }) => Promise<unknown>) =>
            work({ manager }),
          ),
        },
      },
      {
        provide: IdempotencyService,
        useValue: {
          executeOnce: jest.fn(async (_in: unknown, fn: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => {
            const res = await fn();
            return { replayed: false, ...res };
          }),
        },
      },
      { provide: JwtService, useValue: { verifyAsync: verifyAsyncMock } },
      {
        provide: AppConfigService,
        useValue: {
          get: (key: string) => (key === 'NODE_ENV' ? 'test' : 'test-secret'),
        },
      },
    ],
  }).compile();

  return { moduleRef, queryMock, insertMock, verifyAsyncMock };
}
