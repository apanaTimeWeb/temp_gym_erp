// RESPONSIBILITY: Unit tests for AuthGhostOrchestratorService verifying UUIDv4 Idempotency-Key & Rule 81 stub response.
// FLOW: Isolated harness -> AuthGhostOrchestratorService -> validates error and success contracts.

import { AuthGhostIdempotencyException } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-exceptions/auth-session-ghost-restoration.exceptions';
import { AuthGhostOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-services/auth-ghost-orchestrator.service';
import { createAuthGhostTestHarness } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-tests/harness/auth-ghost.harness';

describe('AuthGhostOrchestratorService', () => {
  it('returns documented stub acknowledgement with data: null for valid UUIDv4 Idempotency-Key', async () => {
    const moduleRef = await createAuthGhostTestHarness();
    const service = moduleRef.get(AuthGhostOrchestratorService);

    const result = service.acknowledgeGhostExit(
      '550e8400-e29b-41d4-a716-446655440110',
      '550e8400-e29b-41d4-a716-446655440401',
      'Support ticket completed',
    );
    expect(result.stub).toBe(true);
    expect(result.body.success).toBe(true);
    expect(result.body.data).toBeNull();
  });

  it('rejects missing or non-UUIDv4 Idempotency-Key with 400 Bad Request', async () => {
    const moduleRef = await createAuthGhostTestHarness();
    const service = moduleRef.get(AuthGhostOrchestratorService);

    expect(() => service.acknowledgeGhostExit('u-1', undefined)).toThrow(
      AuthGhostIdempotencyException,
    );
    expect(() => service.acknowledgeGhostExit('u-1', 'not-a-uuid')).toThrow(
      AuthGhostIdempotencyException,
    );
  });
});
