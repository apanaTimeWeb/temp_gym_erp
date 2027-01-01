// RESPONSIBILITY: Defines trusted tenant scope, compact JWT actor, and AsyncLocalStorage request context types (Rules 0G, 39, 52, 57, 83).
// FLOW: RequestContextMiddleware + JwtAuthGuard -> TenantContextService (AsyncLocalStorage) -> Repositories/Services/Logs.

import type { UserRole } from '@/core/constants/auth.roles.constants';

/**
 * Tenant isolation classification declared by every entity and repository method (Rule 0G).
 */
export type TenantScopeType =
  'MASTER_GLOBAL' | 'GYM_SCOPED' | 'BRANCH_SCOPED' | 'PLATFORM_SCOPED' | 'IMMUTABLE_AUDIT';

/**
 * Verified tenant routing and query-filter scope derived strictly from JWT + server authorization.
 * Never populated from client body, query params, or raw x-tenant-id headers (Rule 39).
 */
export interface TenantScope {
  /** Primary gym/organization identifier from verified JWT (undefined for master-only actors). */
  gymId?: string;
  /** Sub-tenant branch identifier for BRANCH_SCOPED resources. */
  branchId?: string;
  /** Server-resolved tenant database routing key (never client-supplied). */
  tenantDbKey?: string;
  /** Authoritative IANA business timezone for day-boundary calculations (Rules 71 & 124). */
  businessTimezone?: string;
}

/**
 * Compact verified JWT access-token claims (Rule 52 — zero large permission arrays).
 * Fine-grained permissions are resolved server-side keyed by role + permVersion (Rule 83).
 */
export interface CompactJwtPayload {
  /** Subject: authenticated user UUID. */
  sub: string;
  /** Single authoritative ERP role enum value. */
  role: UserRole;
  /** Device session UUID binding refresh token rotation & per-device revocation (Rule 52). */
  deviceSessionId: string;
  /** Monotonic permission/token version enabling instant server-side revocation. */
  permVersion: number;
  /** Optional tenant gym UUID (present for tenant-scoped roles). */
  gymId?: string;
  /** Optional branch UUID (present for branch-scoped actors). */
  branchId?: string;
  /** Optional original superadmin actor UUID during audited impersonation/ghost session. */
  impersonatedBy?: string;
  /** Standard JWT issued-at / expiry claims populated by @nestjs/jwt. */
  iat?: number;
  exp?: number;
}

/**
 * Verified actor identity attached to the request execution context after JwtAuthGuard succeeds.
 */
export interface AuthenticatedActor {
  userId: string;
  role: UserRole;
  deviceSessionId: string;
  permVersion: number;
  impersonatedBy?: string;
}

/**
 * Mobile/web compatibility headers recorded purely for observability — NEVER for auth/tenant routing (Rule 120).
 */
export interface ClientMetadata {
  platform?: 'IOS' | 'ANDROID' | 'WEB';
  appVersion?: string;
  acceptLanguage: string;
  ipAddress?: string;
}

/**
 * Complete per-request context stored in Node.js AsyncLocalStorage (Rule 57).
 */
export interface RequestExecutionContext {
  requestId: string;
  traceId: string;
  spanId: string;
  method: string;
  routeTemplate: string;
  routeMatched?: boolean;
  client: ClientMetadata;
  actor?: AuthenticatedActor;
  tenantScope?: TenantScope;
}
