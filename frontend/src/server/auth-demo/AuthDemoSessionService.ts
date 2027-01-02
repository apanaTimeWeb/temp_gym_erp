/**
 * Development & test session service fixture.
 * Strictly used in development / test environments; rejects calls under production.
 */

export interface AuthDemoUser {
  id: string;
  name: string;
  email: string;
  role: 'SUPERADMIN' | 'ADMIN' | 'MANAGER' | 'TRAINER' | 'MEMBER';
  tenantId: string;
}

export interface AuthDemoCredentials {
  accessToken: string;
  refreshToken: string;
  user: AuthDemoUser;
}

const DEMO_USERS: Record<AuthDemoUser['role'], AuthDemoUser> = {
  SUPERADMIN: {
    id: 'mock-superadmin',
    name: 'Demo Superadmin',
    email: 'demo_admin@gym.com',
    role: 'SUPERADMIN',
    tenantId: 'tenant-global',
  },
  ADMIN: {
    id: 'mock-admin',
    name: 'Demo Admin',
    email: 'admin@gymsmart.com',
    role: 'ADMIN',
    tenantId: 'tenant-demo',
  },
  MANAGER: {
    id: 'mock-manager',
    name: 'Demo Manager',
    email: 'manager@gymsmart.com',
    role: 'MANAGER',
    tenantId: 'tenant-demo',
  },
  TRAINER: {
    id: 'mock-trainer',
    name: 'Demo Trainer',
    email: 'trainer@gymsmart.com',
    role: 'TRAINER',
    tenantId: 'tenant-demo',
  },
  MEMBER: {
    id: 'mock-member',
    name: 'Demo Member',
    email: 'member@gymsmart.com',
    role: 'MEMBER',
    tenantId: 'tenant-demo',
  },
};

interface SessionRecord {
  accessToken: string;
  refreshToken: string;
  user: AuthDemoUser;
  accessExpiresAt: number;
  refreshExpiresAt: number;
  idempotencyKey?: string;
  fingerprint?: string;
}

// In-memory session store
const sessionsByAccessToken = new Map<string, SessionRecord>();
const sessionsByRefreshToken = new Map<string, SessionRecord>();
const intentMap = new Map<string, { fingerprint: string; credentials: AuthDemoCredentials }>();

// Mirror the existing AuthSessionConstants.MAX_AGE_SECONDS contract.
// Keep the fixture independent of feature-owned constants.
const ACCESS_TTL_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function sessionExpiry(now: number) {
  return { accessExpiresAt: now + ACCESS_TTL_MS, refreshExpiresAt: now + REFRESH_TTL_MS };
}

function removeRecord(record: SessionRecord): void {
  sessionsByAccessToken.delete(record.accessToken);
  sessionsByRefreshToken.delete(record.refreshToken);
}

/** An idempotent replay must never resurrect expired, rotated or revoked credentials. */
function replayIsLive(credentials: AuthDemoCredentials): boolean {
  const record = sessionsByAccessToken.get(credentials.accessToken);
  return Boolean(record &&
    record.refreshToken === credentials.refreshToken &&
    sessionsByRefreshToken.get(record.refreshToken) === record &&
    Date.now() < record.accessExpiresAt &&
    Date.now() < record.refreshExpiresAt);
}

function generateId(): string {
  // A session identifier must never fall back to time or Math.random.
  return crypto.randomUUID();
}

// Defence in depth: even a direct caller cannot issue or resolve demo credentials in production.
function demoServiceAllowed(): boolean {
  return process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';
}

export const AuthDemoSessionService = {
  findByCredentials(email: string, _password: string): AuthDemoUser | null {
    if (!demoServiceAllowed()) return null;
    // The existing demo credential lookup is email-only. Real credentials are backend-owned.
    void _password;
    const normalized = email.trim().toLowerCase();
    if (normalized === 'superadmin@gymsmart.com') {
      return DEMO_USERS.SUPERADMIN;
    }
    for (const user of Object.values(DEMO_USERS)) {
      if (user.email.toLowerCase() === normalized) {
        return user;
      }
    }
    return null;
  },

  findByRole(role: AuthDemoUser['role']): { readonly user: AuthDemoUser; readonly password: string } {
    if (!demoServiceAllowed()) throw new Error('Demo session service unavailable');
    if (!Object.hasOwn(DEMO_USERS, role)) throw new Error('Unknown demo role');
    const user = DEMO_USERS[role];
    return {
      user,
      password: 'DemoPassword123!',
    };
  },

  issueSession(user: AuthDemoUser): AuthDemoCredentials {
    if (!demoServiceAllowed()) throw new Error('Demo session service unavailable');
    const accessToken = `mock_access_${generateId()}`;
    const refreshToken = `mock_refresh_${generateId()}`;
    const creds: AuthDemoCredentials = {
      accessToken,
      refreshToken,
      user,
    };
    const record: SessionRecord = {
      ...creds,
      ...sessionExpiry(Date.now()),
    };
    sessionsByAccessToken.set(accessToken, record);
    sessionsByRefreshToken.set(refreshToken, record);
    return creds;
  },

  issueSessionForIntent(
    user: AuthDemoUser,
    key: string,
    fingerprint: string
  ): AuthDemoCredentials | null {
    if (!demoServiceAllowed()) return null;
    const existing = intentMap.get(key);
    if (existing) {
      if (existing.fingerprint !== fingerprint) {
        // Idempotency conflict: same key with different intent/payload
        return null;
      }
      return replayIsLive(existing.credentials) ? existing.credentials : null;
    }

    const creds = this.issueSession(user);
    intentMap.set(key, { fingerprint, credentials: creds });
    return creds;
  },

  resolveUserByAccessToken(token: string): AuthDemoUser | null {
    if (!demoServiceAllowed()) return null;
    // Only an actually issued session may resolve; token spelling grants no identity.
    const record = sessionsByAccessToken.get(token);
    if (!record) return null;
    const now = Date.now();
    if (now >= record.refreshExpiresAt) {
      removeRecord(record);
      return null;
    }
    // Keep refresh credentials alive until their own expiry.
    return now < record.accessExpiresAt ? record.user : null;
  },

  isRefreshIdempotencyConflict(key: string, token: string): boolean {
    if (!demoServiceAllowed()) return true;
    const existing = intentMap.get(key);
    if (!existing) return false;
    return existing.fingerprint !== token;
  },

  refreshSession(
    token: string,
    key?: string
  ): { accessToken: string; refreshToken: string } | null {
    if (!demoServiceAllowed()) return null;
    if (key) {
      const existing = intentMap.get(key);
      if (existing) {
        if (existing.fingerprint !== token) {
          return null;
        }
        if (!replayIsLive(existing.credentials)) return null;
        return {
          accessToken: existing.credentials.accessToken,
          refreshToken: existing.credentials.refreshToken,
        };
      }
    }

    const record = sessionsByRefreshToken.get(token);
    if (!record) return null;

    const now = Date.now();
    if (now >= record.refreshExpiresAt) {
      removeRecord(record);
      return null;
    }

    // Invalidate the prior pair before rotating, preserving existing sliding renewal.
    removeRecord(record);

    const newAccessToken = `mock_access_${generateId()}`;
    const newRefreshToken = `mock_refresh_${generateId()}`;

    const newRecord: SessionRecord = {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      user: record.user,
      ...sessionExpiry(now),
      idempotencyKey: key,
    };

    sessionsByAccessToken.set(newAccessToken, newRecord);
    sessionsByRefreshToken.set(newRefreshToken, newRecord);

    const creds = { accessToken: newAccessToken, refreshToken: newRefreshToken };
    if (key) {
      intentMap.set(key, {
        fingerprint: token,
        credentials: { ...creds, user: record.user },
      });
    }

    return creds;
  },

  revokeSession(accessToken: string | undefined, refreshToken: string | undefined): void {
    if (accessToken) {
      const rec = sessionsByAccessToken.get(accessToken);
      if (rec) {
        sessionsByAccessToken.delete(accessToken);
        sessionsByRefreshToken.delete(rec.refreshToken);
      }
    }
    if (refreshToken) {
      const rec = sessionsByRefreshToken.get(refreshToken);
      if (rec) {
        sessionsByRefreshToken.delete(refreshToken);
        sessionsByAccessToken.delete(rec.accessToken);
      }
    }
  },

  resetMockSessions(): void {
    sessionsByAccessToken.clear();
    sessionsByRefreshToken.clear();
    intentMap.clear();
  },
};

export default AuthDemoSessionService;

