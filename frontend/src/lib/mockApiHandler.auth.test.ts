import { describe, expect, it } from 'vitest';
import { handleMockApiRequest } from './mockApiHandler';

describe('authentication and unknown development fixture routing', () => {
  it.each(['/frontend_auth/auth/session', '/auth/session', '/frontend_auth/auth/demo_login', '/auth/demo-login', '/auth/set-cookie', '/auth/exit-ghost-login', '/api/v1/manager/auth/session'])('never simulates authentication at %s', (endpoint) => {
    expect(handleMockApiRequest(endpoint, { method: 'POST', body: JSON.stringify({ role: 'SUPERADMIN', email: 'nobody@example.org', password: 'invalid' }) })).toBeNull();
  });
  it.each(['/auth/me', '/frontend_auth/auth/session', '/frontend_auth/auth/token'])('never fabricates identity at %s', endpoint => {
    expect(handleMockApiRequest(endpoint)).toBeNull();
  });
  it.each(['/api/v1/manager/__unimplemented_fixture__', '/api/v1/trainer/__unimplemented_fixture__'])('does not report success for missing fixture %s', endpoint => {
    expect(handleMockApiRequest(endpoint, { method: 'POST' })).toBeNull();
  });
});
