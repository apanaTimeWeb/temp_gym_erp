import { describe, expect, it } from 'vitest';
import { resolveApiEndpoint } from '@/lib/api_endpoint_policy';

const browser = 'https://app.example.test';
const backend = 'https://api.example.test/v1';
describe('shared API destination policy', () => {
  it('uses the same-origin proxy for relative browser requests', () => {
    expect(resolveApiEndpoint('/api/v1/gyms?q=test', browser, backend)?.href).toBe('https://app.example.test/api/v1/gyms?q=test');
  });
  it('accepts the explicitly configured backend origin', () => {
    expect(resolveApiEndpoint('https://api.example.test/v1/gyms', browser, backend)?.href).toBe('https://api.example.test/v1/gyms');
  });
  it('resolves server-side paths against the configured backend', () => {
    expect(resolveApiEndpoint('/api/v1/gyms', undefined, backend)?.href).toBe('https://api.example.test/api/v1/gyms');
  });
  it.each(['https://foreign.example.test/api', '//foreign.example.test/api', 'https://api.example.test.foreign.test/api', 'https://user:pass@api.example.test/api', 'ftp://api.example.test/api', 'data:text/plain,x', '/api#fragment', ''])(
    'rejects an invalid or unapproved endpoint: %s', endpoint => {
      expect(resolveApiEndpoint(endpoint, browser, backend)).toBeNull();
    },
  );
  it('does not require a valid backend configuration for an existing same-origin proxy', () => {
    expect(resolveApiEndpoint('/api', browser, 'invalid')?.origin).toBe(browser);
  });
  it('rejects relative server requests without a valid configured backend', () => {
    expect(resolveApiEndpoint('/api', undefined, 'invalid')).toBeNull();
  });
});
