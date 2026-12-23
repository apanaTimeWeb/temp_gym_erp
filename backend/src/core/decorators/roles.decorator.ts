// RESPONSIBILITY: Declares typed RBAC, public-route, and authenticated-actor parameter decorators (Rule 83).
// FLOW: Controller annotations -> NestJS Reflector metadata -> JwtAuthGuard & RolesGuard.

import { SetMetadata, createParamDecorator } from '@nestjs/common';

import type { ExecutionContext } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import type { UserRole } from '@/core/constants/auth.roles.constants';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Metadata key for controller-level RBAC role arrays. */
export const ROLES_METADATA_KEY = 'gym_erp:roles';

/** Metadata key marking intentionally unauthenticated endpoints (e.g. login, health, public landing forms). */
export const IS_PUBLIC_METADATA_KEY = 'gym_erp:is_public';

/**
 * Restricts a controller or handler to the specified typed UserRole enum values (Rule 83).
 * Never pass raw strings like 'admin' — always pass UserRole.* enum members.
 *
 * @param roles - One or more authorized UserRole values.
 */
export const Roles = (...roles: UserRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_METADATA_KEY, roles);

/**
 * Explicitly opts a route out of mandatory JWT verification (e.g. /auth/login, /landing/bookings, /health/live).
 */
export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(IS_PUBLIC_METADATA_KEY, true);

/**
 * Extracts the verified AuthenticatedActor populated by JwtAuthGuard from AsyncLocalStorage.
 * AI Notes: Never trust body/query/header userId or gymId — read strictly via @CurrentUser() or TenantContext.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, _ctx: ExecutionContext): AuthenticatedActor | undefined =>
    getCurrentRequestContext()?.actor,
);
