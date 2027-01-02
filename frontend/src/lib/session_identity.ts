// RESPONSIBILITY: Validates the source-declared same-origin identity response without exposing tokens or capability claims.
export interface UserContextOption {
  gymId: string;
  gymName: string;
  branchId?: string;
  branchName?: string;
  role: string;
  isPrimary: boolean;
}

export interface UserProfile {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  tenantId?: string;
  branchId?: string;
  branchName?: string;
  availableContexts?: UserContextOption[];
  permissions?: string[];
  isGhost?: boolean;
  ghostGymName?: string;
  ghostGymCode?: string;
  impersonationSessionId?: string;
}

/**
 * Legacy synchronous identity accessor. The verified Auth contract issues
 * HttpOnly cookies and requires a server-validated session response.
 * The status endpoint is asynchronous; this compatibility accessor cannot
 * resolve it synchronously. Migrate display consumers to usePermissions()
 * or getVerifiedSessionUser(). Never infer identity or permissions from URLs.
 */
export function getUser(): UserProfile | null {
  return null;
}

/**
 * Same-origin host session infrastructure endpoint, source-verified against
 * AuthUrlConfig.PROXY_API.TOKEN and its GET handler. No business endpoint
 * ownership, browser credential reads, or generic apiFetch mock fallback.
 */
const SESSION_STATUS_PATH = '/frontend_auth/auth/token' as const;
const SESSION_ROLES = ['SUPERADMIN', 'ADMIN', 'MANAGER', 'TRAINER', 'MEMBER'] as const;
const PERMISSION_KEY_PATTERN = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const MAX_PERMISSION_KEYS = 200;
const MAX_CONTEXT_OPTIONS = 50;
const MAX_IDENTITY_FIELD_LENGTH = 160;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Accepts only a clean, bounded list of dotted non-wildcard capability keys from the server. */
function parseVerifiedPermissions(value: unknown): string[] | undefined {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_PERMISSION_KEYS) return undefined;
  const unique = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string' || item.length > 80 || !PERMISSION_KEY_PATTERN.test(item)) return undefined;
    unique.add(item);
  }
  return unique.size > 0 ? Array.from(unique) : undefined;
}

function parseAvailableContexts(value: unknown): UserContextOption[] | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const out: UserContextOption[] = [];
  const limit = Math.min(value.length, MAX_CONTEXT_OPTIONS);
  for (let i = 0; i < limit; i += 1) {
    const item: unknown = value[i];
    if (!isRecord(item)) continue;
    const { gymId, gymName, branchId, branchName, role, isPrimary } = item;
    if (
      typeof gymId !== 'string' || !gymId.trim() || gymId.length > MAX_IDENTITY_FIELD_LENGTH ||
      typeof gymName !== 'string' || !gymName.trim() || gymName.length > MAX_IDENTITY_FIELD_LENGTH ||
      typeof role !== 'string' || !SESSION_ROLES.some((r) => r === role) ||
      typeof isPrimary !== 'boolean'
    ) continue;
    out.push({
      gymId: gymId.trim(),
      gymName: gymName.trim(),
      ...(typeof branchId === 'string' && branchId.trim() && branchId.length <= MAX_IDENTITY_FIELD_LENGTH
        ? { branchId: branchId.trim() }
        : {}),
      ...(typeof branchName === 'string' && branchName.trim() && branchName.length <= MAX_IDENTITY_FIELD_LENGTH
        ? { branchName: branchName.trim() }
        : {}),
      role,
      isPrimary,
    });
  }
  return out.length > 0 ? out : undefined;
}

/** Project documented identity fields plus validated server-returned capability keys (never wildcards). */
function parseSessionIdentity(payload: unknown): UserProfile | null {
  if (!isRecord(payload) || payload.success !== true ||
      typeof payload.message !== 'string' || typeof payload.requestId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.requestId) ||
      !isRecord(payload.data) || payload.data.authenticated !== true ||
      !isRecord(payload.data.user)) return null;
  const {
    id,
    name,
    email,
    role,
    tenantId,
    branchId,
    branchName,
    availableContexts,
    permissions,
    isGhost,
    ghostGymName,
    ghostGymCode,
    impersonationSessionId,
  } = payload.data.user;
  if (typeof id !== 'string' || !id.trim() ||
      typeof name !== 'string' || !name.trim() ||
      typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof role !== 'string' || !SESSION_ROLES.some(value => value === role) ||
      (tenantId !== undefined && (typeof tenantId !== 'string' || !tenantId.trim()))) return null;
  const verifiedPermissions = parseVerifiedPermissions(permissions);
  const parsedContexts = parseAvailableContexts(availableContexts);
  return {
    id,
    name,
    email,
    role,
    ...(typeof tenantId === 'string' ? { tenantId } : {}),
    ...(typeof branchId === 'string' && branchId.trim() ? { branchId } : {}),
    ...(typeof branchName === 'string' && branchName.trim() ? { branchName } : {}),
    ...(parsedContexts ? { availableContexts: parsedContexts } : {}),
    ...(verifiedPermissions ? { permissions: verifiedPermissions } : {}),
    ...(isGhost === true ? { isGhost: true } : {}),
    ...(typeof ghostGymName === 'string' && ghostGymName.trim() ? { ghostGymName } : {}),
    ...(typeof ghostGymCode === 'string' && ghostGymCode.trim() ? { ghostGymCode } : {}),
    ...(typeof impersonationSessionId === 'string' && impersonationSessionId.trim()
      ? { impersonationSessionId }
      : {}),
  };
}

/** Fetch a fresh sanitized identity; never store session data in browser storage. */
export async function getVerifiedSessionUser(signal?: AbortSignal): Promise<UserProfile | null> {
  if (typeof window === 'undefined' || signal?.aborted) return null;
  try {
    const response = await fetch(SESSION_STATUS_PATH, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      headers: { Accept: 'application/json' },
      signal,
    });
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return null;
    const payload: unknown = await response.json();
    return signal?.aborted ? null : parseSessionIdentity(payload);
  } catch {
    return null;
  }
}

