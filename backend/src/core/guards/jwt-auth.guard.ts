// RESPONSIBILITY: Verifies JWT access tokens strictly from Authorization Bearer header or HttpOnly cookie (Rules 0G, 39, 52, 83).
// FLOW: Incoming HTTP request -> JwtAuthGuard -> verifies compact claims -> enriches RequestExecutionContext (AsyncLocalStorage).

import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import { AppConfigService } from '@/core/config/app-config.service';
import { AUTH_SESSION_COOKIES, UserRole } from '@/core/constants/auth.roles.constants';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { IS_PUBLIC_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import type { CompactJwtPayload } from '@/core/types/tenant-context.types';
import type { Request } from 'express';

const VALID_ROLES = new Set<string>(Object.values(UserRole));

/**
 * Extracts raw JWT access token from Authorization Bearer header first, falling back to HttpOnly cookie.
 * Never reads tokens from query strings or request bodies (Rule 52).
 */
function extractAccessToken(req: Request): string | undefined {
  const authHeader = req.headers[HTTP_HEADERS.AUTHORIZATION];
  if (typeof authHeader === 'string' && authHeader.startsWith(HTTP_HEADERS.BEARER_PREFIX)) {
    const token = authHeader.slice(HTTP_HEADERS.BEARER_PREFIX.length).trim();
    if (token.length > 0) {
      return token;
    }
  }

  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) {
    return undefined;
  }

  for (const segment of cookieHeader.split(';')) {
    const [rawKey, ...rest] = segment.split('=');
    if (rawKey?.trim() === AUTH_SESSION_COOKIES.ACCESS_TOKEN) {
      const value = rest.join('=').trim();
      return value.length > 0 ? decodeURIComponent(value) : undefined;
    }
  }
  return undefined;
}

/**
 * Global JWT authentication guard validating compact token claims and populating trusted TenantScope.
 * Raw client x-tenant-id headers, body params, and query strings are NEVER trusted (Rule 0G & Rule 39).
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly appConfig: AppConfigService,
  ) {}

  /**
   * Authenticates the request unless explicitly marked @Public().
   *
   * @param context - NestJS execution context.
   * @returns True when request carries a verified compact JWT payload.
   * @throws UnauthorizedException with canonical errorCode when token is absent, expired, or invalid.
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_METADATA_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const req = context.switchToHttp().getRequest<Request>();
    const token = extractAccessToken(req);
    if (!token) {
      this.throwUnauthorized(
        CORE_ERROR_CODES.AUTH_TOKEN_MISSING,
        'Authentication token is required.',
      );
    }

    const payload = await this.verifyCompactToken(token);
    this.populateContext(payload);
    return true;
  }

  /**
   * Verifies JWT signature and compact claim structure using configured access secret.
   */
  private async verifyCompactToken(token: string): Promise<CompactJwtPayload> {
    let payload: CompactJwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<CompactJwtPayload>(token, {
        secret: this.appConfig.get('JWT_ACCESS_SECRET'),
      });
    } catch (error) {
      const isExpired = error instanceof Error && error.name === 'TokenExpiredError';
      this.throwUnauthorized(
        isExpired ? CORE_ERROR_CODES.AUTH_TOKEN_EXPIRED : CORE_ERROR_CODES.AUTH_TOKEN_INVALID,
        isExpired
          ? 'Your session has expired. Please sign in again.'
          : 'Invalid authentication token.',
      );
    }

    if (!payload.sub || !VALID_ROLES.has(payload.role) || !payload.deviceSessionId) {
      this.throwUnauthorized(
        CORE_ERROR_CODES.AUTH_TOKEN_INVALID,
        'Invalid authentication token claims.',
      );
    }
    return payload;
  }

  /**
   * Writes verified actor and tenant scope strictly into AsyncLocalStorage (Rule 57).
   */
  private populateContext(payload: CompactJwtPayload): void {
    const store = getCurrentRequestContext();
    if (!store) {
      return;
    }
    store.actor = {
      userId: payload.sub,
      role: payload.role,
      deviceSessionId: payload.deviceSessionId,
      permVersion: typeof payload.permVersion === 'number' ? payload.permVersion : 0,
      impersonatedBy: payload.impersonatedBy,
    };
    store.tenantScope = {
      gymId: payload.gymId,
      branchId: payload.branchId,
      businessTimezone: this.appConfig.get('DEFAULT_BUSINESS_TIMEZONE'),
    };
  }

  /**
   * Throws a typed UnauthorizedException carrying canonical metadata for ValidationExceptionFilter.
   */
  private throwUnauthorized(errorCode: string, message: string): never {
    throw new UnauthorizedException({
      message,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}
