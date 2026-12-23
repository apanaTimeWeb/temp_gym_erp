// RESPONSIBILITY: Exposes typed accessors over AsyncLocalStorage request & tenant context (Rules 0G, 39, 57).
// FLOW: JwtAuthGuard populates store -> TenantContextService -> Repositories, Services, Outbox, Logging.

import { ForbiddenException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import {
  getCurrentRequestContext,
  requestContextStorage,
} from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import type {
  AuthenticatedActor,
  RequestExecutionContext,
  TenantScope,
} from '@/core/types/tenant-context.types';

/**
 * Fail-fast AsyncLocalStorage context reader eliminating tenant/trace prop-drilling across layers (Rule 57).
 */
@Injectable()
export class TenantContextService {
  /**
   * Executes a worker/job/test callback inside an explicit trusted AsyncLocalStorage scope.
   */
  runWithContext<T>(context: RequestExecutionContext, fn: () => T): T {
    return requestContextStorage.run(context, fn);
  }

  /**
   * Returns current correlation request UUID (generates fallback UUIDv4 for isolated non-HTTP contexts).
   */
  getRequestId(): string {
    return getCurrentRequestContext()?.requestId ?? generateUuidV4();
  }

  /**
   * Returns current distributed trace ID when executing inside a request/job scope.
   */
  getTraceId(): string | undefined {
    return getCurrentRequestContext()?.traceId;
  }

  /**
   * Returns authenticated actor or undefined for public endpoints.
   */
  getActorOrUndefined(): AuthenticatedActor | undefined {
    return getCurrentRequestContext()?.actor;
  }

  /**
   * Returns verified authenticated actor or fails fast with HTTP 401.
   */
  requireActor(): AuthenticatedActor {
    const actor = getCurrentRequestContext()?.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: 'Authenticated actor context is required.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: CORE_ERROR_CODES.AUTH_TOKEN_MISSING,
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }
    return actor;
  }

  /**
   * Returns full verified TenantScope (may have undefined gymId for MASTER_GLOBAL superadmins).
   */
  getTenantScope(): TenantScope {
    return getCurrentRequestContext()?.tenantScope ?? {};
  }

  /**
   * Returns verified gymId from JWT context or fails fast with HTTP 403 (Rule 0G).
   */
  getGymId(): string {
    const gymId = getCurrentRequestContext()?.tenantScope?.gymId;
    if (!gymId) {
      throw new ForbiddenException({
        message: 'Verified tenant gym scope is required.',
        error: ERROR_CATEGORIES.FORBIDDEN,
        errorCode: CORE_ERROR_CODES.TENANT_CONTEXT_MISSING,
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
    return gymId;
  }

  /**
   * Returns verified branchId from JWT context or fails fast with HTTP 403 for BRANCH_SCOPED entities (Rule 0G).
   */
  getBranchId(): string {
    const branchId = getCurrentRequestContext()?.tenantScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({
        message: 'Verified branch scope is required.',
        error: ERROR_CATEGORIES.FORBIDDEN,
        errorCode: CORE_ERROR_CODES.TENANT_CONTEXT_MISSING,
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
    return branchId;
  }

  /**
   * Attaches the server-resolved tenant DB routing key strictly after server-side authorization (Rule 39).
   */
  setResolvedTenantDbKey(tenantDbKey: string): void {
    const store = getCurrentRequestContext();
    if (!store) {
      throw new ForbiddenException({
        message: 'Cannot bind tenant database outside an active request context.',
        error: ERROR_CATEGORIES.FORBIDDEN,
        errorCode: CORE_ERROR_CODES.TENANT_CONTEXT_MISSING,
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
    store.tenantScope = { ...(store.tenantScope ?? {}), tenantDbKey };
  }
}
