// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for cache management (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import {
  HttpStatus,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_CACHE_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-constants/superadmin-cache-management.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminCacheUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.system_ops_cache_management.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_CACHE_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised honestly when Redis is disabled/unreachable during a flush command (never fake success — Rule 113). */
export class SuperadminCacheRedisUnavailableException extends ServiceUnavailableException {
  constructor() {
    super({
      message: 'Redis cache service is currently unavailable.',
      messageKey: 'errors.system_ops_cache_management.redisUnavailable',
      error: ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
      errorCode: SUPERADMIN_CACHE_ERROR_CODES.REDIS_UNAVAILABLE,
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    });
  }
}

/** Raised when one or more requested tenant UUIDs do not exist or are soft-deleted in MASTER_DB.platform_gyms. */
export class SuperadminCacheTenantNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'One or more requested tenants were not found.',
      messageKey: 'errors.system_ops_cache_management.tenantNotFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_CACHE_ERROR_CODES.TENANT_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}
