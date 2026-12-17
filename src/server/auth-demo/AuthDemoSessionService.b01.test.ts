import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthDemoSessionService } from './AuthDemoSessionService';

afterEach(() => vi.unstubAllEnvs());

describe('host demo session production isolation', () => {
  it('does not resolve or issue local credentials in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(AuthDemoSessionService.findByCredentials('demo_admin@gym.com', 'test')).toBeNull();
    expect(() => AuthDemoSessionService.findByRole('SUPERADMIN')).toThrow('Demo session service unavailable');
    expect(AuthDemoSessionService.resolveUserByAccessToken('mock_access_test')).toBeNull();
    expect(AuthDemoSessionService.refreshSession('mock_refresh_test')).toBeNull();
    expect(AuthDemoSessionService.issueSessionForIntent({
      id: 'fixture', name: 'Fixture', email: 'fixture@example.test',
      role: 'SUPERADMIN', tenantId: 'fixture',
    }, 'intent', 'fingerprint')).toBeNull();
  });
});
