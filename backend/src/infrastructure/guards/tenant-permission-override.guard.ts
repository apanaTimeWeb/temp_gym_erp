// RESPONSIBILITY: Live RBAC guard enforcing TENANT_DB staff & role permission overrides for MANAGER/TRAINER routes (IMP-0042).
// FLOW: JwtAuthGuard -> RolesGuard -> TenantPermissionOverrideGuard -> Controller (staff override takes precedence over role override).

import { CanActivate, ExecutionContext, ForbiddenException, HttpStatus, Injectable, Logger, Optional, ServiceUnavailableException } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

function matchesPrefix(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

function resolvePermissionKey(method: string, rawPath: string): string | null {
  const m = method.toUpperCase();
  const isRead = m === 'GET' || m === 'HEAD';
  const path = (rawPath.split('?')[0] ?? '').toLowerCase().replace(/^\/api\/v\d+\//, '/').replace(/^\/api\//, '/');

  if (matchesPrefix(path, '/manager/members')) {
    if (isRead) return 'members.view';
    if (m === 'POST') return 'members.create';
    if (m === 'DELETE') return 'members.delete';
    return 'members.edit';
  }
  if (matchesPrefix(path, '/manager/finance')) return isRead ? 'finance.view' : 'finance.collect';
  if (matchesPrefix(path, '/manager/expenses')) return isRead ? 'finance.view' : 'finance.expenses';
  if (matchesPrefix(path, '/manager/hr') || matchesPrefix(path, '/manager/staff')) return isRead ? 'hr.view' : 'hr.manage';
  if (matchesPrefix(path, '/manager/attendance')) return isRead ? 'attendance.view' : 'attendance.mark';
  if (matchesPrefix(path, '/manager/reports')) return isRead ? 'reports.view' : 'reports.export';
  if (matchesPrefix(path, '/manager/settings')) return isRead ? 'settings.view' : 'settings.edit';
  if (matchesPrefix(path, '/manager/store') || matchesPrefix(path, '/manager/sales')) return isRead ? 'store.view' : 'store.manage';
  if (matchesPrefix(path, '/manager/plans') || matchesPrefix(path, '/manager/referrals')) return isRead ? 'members.view' : 'members.edit';
  if (matchesPrefix(path, '/manager/schedule') || matchesPrefix(path, '/manager/pt')) return isRead ? 'schedule.view' : 'schedule.manage';
  if (
    matchesPrefix(path, '/manager/communications') ||
    matchesPrefix(path, '/manager/inquiries') ||
    matchesPrefix(path, '/manager/grievance')
  ) {
    return isRead ? 'communications.view' : 'communications.manage';
  }
  if (matchesPrefix(path, '/manager/maintenance') || matchesPrefix(path, '/manager/support-tickets')) {
    return isRead ? 'operations.view' : 'operations.manage';
  }
  if (matchesPrefix(path, '/manager/library') || matchesPrefix(path, '/manager/workout')) {
    return isRead ? 'library.view' : 'library.manage';
  }
  if (
    matchesPrefix(path, '/trainer/trainer_members') ||
    matchesPrefix(path, '/trainer/trainer_progress_tracking') ||
    matchesPrefix(path, '/trainer/trainer_progress_comparison')
  ) {
    return isRead ? 'members.view' : 'members.edit';
  }
  if (matchesPrefix(path, '/trainer/attendance') || matchesPrefix(path, '/trainer/trainer_member_attendance')) {
    return isRead ? 'attendance.view' : 'attendance.mark';
  }
  if (
    matchesPrefix(path, '/trainer/schedule') ||
    matchesPrefix(path, '/trainer/trainer_schedule') ||
    matchesPrefix(path, '/trainer/sessions') ||
    matchesPrefix(path, '/trainer/trainer_sessions')
  ) {
    return isRead ? 'schedule.view' : 'schedule.manage';
  }
  if (matchesPrefix(path, '/trainer/trainer_workout') || matchesPrefix(path, '/trainer/trainer_library')) {
    return isRead ? 'library.view' : 'library.manage';
  }
  if (matchesPrefix(path, '/trainer/earnings') || matchesPrefix(path, '/trainer/trainer_earnings')) {
    return isRead ? 'finance.view' : 'finance.collect';
  }
  return null;
}

/** Enforces explicit is_allowed = false overrides from tenant_staff_permission_overrides / tenant_role_permission_overrides. */
@Injectable()
export class TenantPermissionOverrideGuard implements CanActivate {
  private readonly logger = new Logger(TenantPermissionOverrideGuard.name);

  constructor(
    @Optional() private readonly tenantContext?: TenantContextService,
    @Optional() private readonly tenantDbManager?: TenantDataSourceManagerService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http' || !this.tenantDbManager || !this.tenantContext) return true;
    const req = context.switchToHttp().getRequest<{
      method?: string;
      originalUrl?: string;
      url?: string;
      user?: AuthenticatedActor;
    }>();
    const store = getCurrentRequestContext();
    const user = store?.actor ?? req.user;
    if (!user?.userId) return true;
    if (user.role !== UserRole.MANAGER && user.role !== UserRole.TRAINER) return true;
    const gymId = store?.tenantScope?.gymId ?? (() => {
      try { return this.tenantContext.getGymId(); } catch { return null; }
    })();
    if (!gymId) return true;

    const permissionKey = resolvePermissionKey(req.method ?? 'GET', req.originalUrl ?? req.url ?? '');
    if (!permissionKey) return true;

    let ds;
    try {
      ds = await this.tenantDbManager.getCurrentTenantDataSource();
    } catch (err) {
      this.logger.error(`Permission override check failed to acquire tenant datasource: ${err instanceof Error ? err.name : 'unknown'}`);
      throw new ServiceUnavailableException({
        message: 'Permission verification service is temporarily unavailable.',
        error: ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
        errorCode: 'PERMISSION.OVERRIDE.UNAVAILABLE',
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      });
    }

    try {
      const staffRows = extractReturningRows<{ is_allowed: boolean }>(
        await ds.query(
          `SELECT o."is_allowed"
           FROM "tenant_staff_permission_overrides" o
           INNER JOIN "staff" s ON s."id" = o."staff_id" AND s."gym_id" = o."gym_id" AND s."deleted_at" IS NULL
           WHERE o."gym_id" = $1::uuid
             AND s."user_id" = $2::uuid
             AND o."permission_key" = $3
             AND o."deleted_at" IS NULL
           LIMIT 1`,
          [gymId, user.userId, permissionKey],
        ),
      );
      const staffOverride = staffRows[0];
      if (staffOverride) {
        if (!staffOverride.is_allowed) {
          throw new ForbiddenException({
            message: `Access denied by staff permission override (${permissionKey}).`,
            error: ERROR_CATEGORIES.FORBIDDEN,
            errorCode: 'PERMISSION.OVERRIDE.DENIED',
            statusCode: HttpStatus.FORBIDDEN,
          });
        }
        return true;
      }

      const roleRows = extractReturningRows<{ is_allowed: boolean }>(
        await ds.query(
          `SELECT "is_allowed"
           FROM "tenant_role_permission_overrides"
           WHERE "gym_id" = $1::uuid
             AND UPPER("role_code") = UPPER($2)
             AND "permission_key" = $3
             AND "deleted_at" IS NULL
           LIMIT 1`,
          [gymId, user.role, permissionKey],
        ),
      );
      const roleOverride = roleRows[0];
      if (roleOverride && !roleOverride.is_allowed) {
        throw new ForbiddenException({
          message: `Access denied by role permission override (${permissionKey}).`,
          error: ERROR_CATEGORIES.FORBIDDEN,
          errorCode: 'PERMISSION.OVERRIDE.DENIED',
          statusCode: HttpStatus.FORBIDDEN,
        });
      }
      return true;
    } catch (err) {
      if (err instanceof ForbiddenException) throw err;
      this.logger.error(`Permission override check failed due to DB error: ${err instanceof Error ? err.name : 'unknown'}`);
      throw new ServiceUnavailableException({
        message: 'Permission verification service is temporarily unavailable.',
        error: ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
        errorCode: 'PERMISSION.OVERRIDE.UNAVAILABLE',
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      });
    }
  }
}
