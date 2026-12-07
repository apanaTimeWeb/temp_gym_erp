import { describe, expect, it } from 'vitest';
import { handleMockApiRequest } from './mockApiHandler';

describe('credential login transport', () => {
  it.each(['/frontend_auth/auth/session', '/auth/session'])('never mocks POST credentials at %s', (endpoint) => {
    expect(handleMockApiRequest(endpoint, { method: 'POST', body: JSON.stringify({ email: 'nobody@example.org', password: 'invalid' }) })).toBeNull();
  });
});
