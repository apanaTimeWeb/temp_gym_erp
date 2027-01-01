// RESPONSIBILITY: Enforces declarative controller-layer RBAC using typed UserRole enums (Rule 83).
// FLOW: JwtAuthGuard populates actor -> RolesGuard checks @Roles(...) metadata -> allow or HTTP 403.

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { IS_PUBLIC_METADATA_KEY, ROLES_METADATA_KEY } from '@/core/decorators/roles.decorator';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import type { UserRole } from '@/core/constants/auth.roles.constants';

/**
 * Centralized role-based access control guard.
 * Eliminates inline `if (user.role === ...)` checks inside services/repositories (Rule 83).
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  /**
   * Checks whether the authenticated actor holds at least one required role for the handler.
   *
   * @param context - NestJS execution context.
   * @returns True when route is public, has no @Roles() constraint, or actor role matches.
   * @throws ForbiddenException with AUTH.ROLE.FORBIDDEN when role is missing or disallowed.
   */
  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_METADATA_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_METADATA_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const actor = getCurrentRequestContext()?.actor;
    if (!actor || !requiredRoles.includes(actor.role)) {
      throw new ForbiddenException({
        message: 'You do not have permission to perform this action.',
        error: ERROR_CATEGORIES.FORBIDDEN,
        errorCode: CORE_ERROR_CODES.AUTH_ROLE_FORBIDDEN,
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    return true;
  }
}
