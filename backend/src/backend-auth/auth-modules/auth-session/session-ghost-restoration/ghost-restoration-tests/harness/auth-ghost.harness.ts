// RESPONSIBILITY: Standalone NestJS testing harness for session-ghost-restoration offline tests (Gate 8).
// FLOW: Jest specs -> createAuthGhostTestHarness() -> isolated module with mocked TenantContext.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { AuthGhostCommandController } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-controllers/auth-ghost-command.controller';
import { AuthGhostOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-services/auth-ghost-orchestrator.service';

/** Builds an isolated TestingModule for session-ghost-restoration. */
export async function createAuthGhostTestHarness(): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [AuthGhostCommandController],
    providers: [
      AuthGhostOrchestratorService,
      {
        provide: TenantContextService,
        useValue: {
          getRequestId: () => '550e8400-e29b-41d4-a716-446655440499',
          getActor: () => ({ userId: '550e8400-e29b-41d4-a716-446655440110' }),
          getActorOrUndefined: () => ({ userId: '550e8400-e29b-41d4-a716-446655440110' }),
        },
      },
    ],
  }).compile();
}
