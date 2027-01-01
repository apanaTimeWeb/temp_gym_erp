import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthDemoSessionService as service } from '@/server/auth-demo/AuthDemoSessionService';

const START = new Date('2026-01-01T00:00:00Z');
const ACCESS = 15 * 60 * 1000;
const REFRESH = 7 * 24 * 60 * 60 * 1000;
const at = (offset: number) => vi.setSystemTime(new Date(START.getTime() + offset));

beforeEach(() => {
  vi.useFakeTimers();
  at(0);
  service.resetMockSessions();
});
afterEach(() => {
  service.resetMockSessions();
  vi.useRealTimers();
});

describe('SH01 demo session expiration and replay', () => {
  const issue = () => service.issueSession(service.findByRole('ADMIN').user);

  it('allows issued access until the exact access expiry boundary', () => {
    const credentials = issue();
    at(ACCESS - 1);
    expect(service.resolveUserByAccessToken(credentials.accessToken)).toEqual(credentials.user);
    at(ACCESS);
    expect(service.resolveUserByAccessToken(credentials.accessToken)).toBeNull();
  });

  it('allows unexpired refresh after access expiry and rotates both tokens', () => {
    const credentials = issue();
    at(ACCESS);
    const next = service.refreshSession(credentials.refreshToken);
    expect(next).not.toBeNull();
    if (!next) throw new Error('Expected refresh rotation');
    expect(service.resolveUserByAccessToken(credentials.accessToken)).toBeNull();
    expect(service.refreshSession(credentials.refreshToken)).toBeNull();
    expect(service.resolveUserByAccessToken(next.accessToken)).toEqual(credentials.user);
    at(ACCESS * 2);
    expect(service.resolveUserByAccessToken(next.accessToken)).toBeNull();
  });

  it('rejects refresh at the exact refresh expiry boundary', () => {
    const credentials = issue();
    at(REFRESH);
    expect(service.refreshSession(credentials.refreshToken)).toBeNull();
    expect(service.resolveUserByAccessToken(credentials.accessToken)).toBeNull();
  });

  it('preserves live idempotent login retries but rejects expired or conflicting retries', () => {
    const user = service.findByRole('ADMIN').user;
    const first = service.issueSessionForIntent(user, 'login-intent', 'same-request');
    expect(first).not.toBeNull();
    expect(service.issueSessionForIntent(user, 'login-intent', 'same-request')).toEqual(first);
    expect(service.issueSessionForIntent(user, 'login-intent', 'different-request')).toBeNull();
    at(ACCESS);
    expect(service.issueSessionForIntent(user, 'login-intent', 'same-request')).toBeNull();
  });

  it('rejects idempotent login replay after revocation', () => {
    const user = service.findByRole('ADMIN').user;
    const first = service.issueSessionForIntent(user, 'login-intent', 'same-request');
    if (!first) throw new Error('Expected issued session');
    service.revokeSession(first.accessToken, first.refreshToken);
    expect(service.issueSessionForIntent(user, 'login-intent', 'same-request')).toBeNull();
  });

  it('preserves live refresh retry but rejects replay after another rotation', () => {
    const first = issue();
    const second = service.refreshSession(first.refreshToken, 'refresh-one');
    if (!second) throw new Error('Expected rotated session');
    expect(service.refreshSession(first.refreshToken, 'refresh-one')).toEqual(second);
    expect(service.refreshSession(second.refreshToken, 'refresh-two')).not.toBeNull();
    expect(service.refreshSession(first.refreshToken, 'refresh-one')).toBeNull();
  });

  it('rejects refresh replay after the returned access token expires', () => {
    const first = issue();
    expect(service.refreshSession(first.refreshToken, 'refresh-intent')).not.toBeNull();
    at(ACCESS);
    expect(service.refreshSession(first.refreshToken, 'refresh-intent')).toBeNull();
  });

  it('keeps revocation effective after access expiry but before refresh expiry', () => {
    const first = issue();
    at(ACCESS);
    expect(service.resolveUserByAccessToken(first.accessToken)).toBeNull();
    service.revokeSession(first.accessToken, undefined);
    expect(service.refreshSession(first.refreshToken)).toBeNull();
  });
});
