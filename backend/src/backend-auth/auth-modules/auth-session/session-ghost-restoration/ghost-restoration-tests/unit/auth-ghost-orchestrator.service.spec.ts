// RESPONSIBILITY: Unit tests for real AuthGhostOrchestratorService revocation, ledger closeout, and guard checks (BUG-0255).
// FLOW: Isolated harness -> AuthGhostOrchestratorService -> validates error and success contracts.

import { UserRole } from '@/core/constants/auth.roles.constants';

import { AuthGhostIdempotencyException } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-exceptions/auth-session-ghost-restoration.exceptions';
import { AuthGhostOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-services/auth-ghost-orchestrator.service';
import { createAuthGhostTestHarness } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-tests/harness/auth-ghost.harness';

const GHOST_ACTOR = {
  userId: '550e8400-e29b-41d4-a716-446655440110',
  role: UserRole.ADMIN,
  deviceSessionId: '550e8400-e29b-41d4-a716-446655440222',
  permVersion: 1,
  impersonatedBy: '550e8400-e29b-41d4-a716-446655440999',
};

describe('AuthGhostOrchestratorService', () => {
  it('revokes ghost session, closes ledger row, emits audit/outbox, and validates backup token', async () => {
    const { moduleRef, queryMock, insertMock } = await createAuthGhostTestHarness();
    const service = moduleRef.get(AuthGhostOrchestratorService);

    const result = await service.exitGhostSession(
      GHOST_ACTOR,
      '550e8400-e29b-41d4-a716-446655440401',
      'Support ticket completed',
      'valid-backup-jwt',
    );
    expect(result.restored).toBe(true);
    expect(result.cookiesRestored).toBe(true);
    expect(result.body.success).toBe(true);
    expect(result.body.data.impersonationSessionId).toBe('550e8400-e29b-41d4-a716-446655440888');
    expect(queryMock).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE "auth_device_sessions"'),
      expect.any(Array),
    );
    expect(insertMock).toHaveBeenCalledTimes(2);
  });

  it('rejects missing/invalid Idempotency-Key and non-impersonated sessions with 400 Bad Request', async () => {
    const { moduleRef } = await createAuthGhostTestHarness();
    const service = moduleRef.get(AuthGhostOrchestratorService);

    await expect(service.exitGhostSession(GHOST_ACTOR, undefined)).rejects.toThrow(
      AuthGhostIdempotencyException,
    );
    await expect(service.exitGhostSession(GHOST_ACTOR, 'not-a-uuid')).rejects.toThrow(
      AuthGhostIdempotencyException,
    );
    await expect(
      service.exitGhostSession(
        { ...GHOST_ACTOR, impersonatedBy: undefined },
        '550e8400-e29b-41d4-a716-446655440401',
      ),
    ).rejects.toThrow(AuthGhostIdempotencyException);
  });
});
