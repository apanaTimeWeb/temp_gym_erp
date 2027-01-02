// RESPONSIBILITY: Resolves authorized multi-gym/multi-branch contexts and executes safe JWT context switching (Rules 0G, 39, 52, 83, 103).
// FLOW: AuthSessionQueryController / AuthSessionCommandController -> AuthSessionContextService -> MASTER_DB + TENANT_DB.

import { createHash } from 'node:crypto';

import { BadRequestException, ForbiddenException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AppConfigService } from '@/core/config/app-config.service';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { AUTH_SESSION_ERROR_CODES } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-constants/auth-session-status-refresh-and-restore.constants';
import { AuthSessionReadRepository } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-session-read.repository';
import { AuthSessionWriteRepository } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-session-write.repository';

import type { AuthSessionSwitchContextDto } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-dto/auth-session-switch-context.dto';
import type {
  AuthSessionContextOption,
  AuthSessionPublicUser,
  AuthSessionSwitchContextPayload,
} from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-types/auth-session-status-refresh-and-restore.types';
import type { AuthenticatedActor, CompactJwtPayload } from '@/core/types/tenant-context.types';

interface MembershipRow {
  role: UserRole;
  gym_id: string;
  gym_name: string;
  db_name: string;
  branch_id: string | null;
  perm_version: number;
  is_primary: boolean;
}

interface BranchRow {
  id: string;
  name: string;
}

/** Handles multi-gym and multi-branch discovery + verified context switching persisted on device sessions. */
@Injectable()
export class AuthSessionContextService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly jwtService: JwtService,
    private readonly appConfig: AppConfigService,
    private readonly readRepo: AuthSessionReadRepository,
    private readonly writeRepo: AuthSessionWriteRepository,
    @Optional() private readonly tenantDbManager?: TenantDataSourceManagerService,
  ) {}

  /** Enriches /auth/me user profile with current branch info and all authorized gym/branch contexts. */
  async enrichProfileContexts(
    profile: AuthSessionPublicUser,
    actor?: AuthenticatedActor,
    scopeOverride?: { gymId?: string | null; branchId?: string | null; role?: UserRole },
  ): Promise<AuthSessionPublicUser> {
    const memberships = await this.loadActiveMemberships(profile.id);
    if (memberships.length === 0) return profile;

    const currentScope = getCurrentRequestContext()?.tenantScope;
    const activeGymId =
      scopeOverride?.gymId ?? currentScope?.gymId ?? profile.tenantId ?? memberships[0]!.gym_id;
    const activeRole = scopeOverride?.role ?? actor?.role ?? profile.role;
    const activeBranchId =
      scopeOverride?.branchId !== undefined
        ? (scopeOverride.branchId ?? undefined)
        : (currentScope?.branchId ?? memberships.find((m) => m.gym_id === activeGymId)?.branch_id ?? undefined);
    const contexts: AuthSessionContextOption[] = [];

    for (const m of memberships) {
      const branches = await this.loadAuthorizedBranches(m, profile.id);
      if (branches.length > 0) {
        for (const b of branches) {
          contexts.push({
            gymId: m.gym_id, gymName: m.gym_name, branchId: b.id, branchName: b.name,
            role: m.role, isPrimary: m.is_primary && (!m.branch_id || m.branch_id === b.id),
          });
        }
      } else {
        contexts.push({
          gymId: m.gym_id, gymName: m.gym_name,
          ...(m.branch_id ? { branchId: m.branch_id } : {}),
          role: m.role, isPrimary: m.is_primary,
        });
      }
    }

    const activeBranch = activeBranchId
      ? contexts.find((c) => c.gymId === activeGymId && c.branchId === activeBranchId)
      : undefined;

    return {
      ...profile,
      role: activeRole,
      tenantId: activeGymId,
      ...(activeBranchId ? { branchId: activeBranchId } : {}),
      ...(activeBranch?.branchName ? { branchName: activeBranch.branchName } : {}),
      availableContexts: contexts,
    };
  }

  /** Switches the authenticated session's active gym/branch context after verifying DB authorization. */
  async switchContext(
    actor: AuthenticatedActor,
    dto: AuthSessionSwitchContextDto,
    idempotencyKey: string | undefined,
  ): Promise<{ replayed: boolean; payload: AuthSessionSwitchContextPayload }> {
    if (!dto.gymId && !dto.branchId) {
      throw new BadRequestException({
        message: 'At least gymId or branchId is required to switch context.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: AUTH_SESSION_ERROR_CODES.CONTEXT_EMPTY,
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    const targetGymId = dto.gymId ?? getCurrentRequestContext()?.tenantScope?.gymId;
    if (!targetGymId) {
      throw new ForbiddenException({
        message: 'Target gym context is not accessible for this account.',
        error: ERROR_CATEGORIES.FORBIDDEN,
        errorCode: AUTH_SESSION_ERROR_CODES.CONTEXT_FORBIDDEN,
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    const mds = await this.masterDb.getDataSource();
    const freshHolder: { payload: AuthSessionSwitchContextPayload | null } = { payload: null };

    const outcome = await this.idempotency.executeOnce<Record<string, unknown>>(
      {
        dataSource: mds, actorId: actor.userId, tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/auth/switch-context', idempotencyKey,
        payload: { sessionId: actor.deviceSessionId, gymId: targetGymId, branchId: dto.branchId ?? null },
      },
      async () => {
        const memberships = await this.loadActiveMemberships(actor.userId);
        const target = memberships.find((m) => m.gym_id === targetGymId);
        if (!target) {
          throw new ForbiddenException({
            message: 'You do not have an active membership for the requested gym.',
            error: ERROR_CATEGORIES.FORBIDDEN,
            errorCode: AUTH_SESSION_ERROR_CODES.CONTEXT_FORBIDDEN,
            statusCode: HttpStatus.FORBIDDEN,
          });
        }

        let resolvedBranchId: string | null = dto.branchId ?? target.branch_id ?? null;
        if (dto.branchId) {
          const allowed = await this.loadAuthorizedBranches(target, actor.userId);
          const match = allowed.find((b) => b.id === dto.branchId);
          if (!match) {
            throw new ForbiddenException({
              message: 'You do not have access to the requested branch.',
              error: ERROR_CATEGORIES.FORBIDDEN,
              errorCode: AUTH_SESSION_ERROR_CODES.CONTEXT_FORBIDDEN,
              statusCode: HttpStatus.FORBIDDEN,
            });
          }
          resolvedBranchId = match.id;
        }

        const tokenFamilyId = generateUuidV4();
        const refreshTtl = this.appConfig.get('JWT_REFRESH_EXPIRES_SECONDS');
        const accessClaims: CompactJwtPayload = {
          sub: actor.userId, role: target.role, deviceSessionId: actor.deviceSessionId,
          permVersion: target.perm_version, gymId: target.gym_id,
          ...(resolvedBranchId ? { branchId: resolvedBranchId } : {}),
        };
        const accessToken = await this.jwtService.signAsync(accessClaims, {
          secret: this.appConfig.get('JWT_ACCESS_SECRET'),
          expiresIn: this.appConfig.get('JWT_ACCESS_EXPIRES_SECONDS'),
        });
        const refreshToken = await this.jwtService.signAsync(
          { sub: actor.userId, deviceSessionId: actor.deviceSessionId, tokenFamilyId, jti: generateUuidV4() },
          { secret: this.appConfig.get('JWT_REFRESH_SECRET'), expiresIn: refreshTtl },
        );
        const newHash = createHash('sha256').update(refreshToken, 'utf8').digest('hex');

        await this.unitOfWork.execute(mds, (session) =>
          this.writeRepo.switchSessionContext(session.manager, {
            sessionId: actor.deviceSessionId, userId: actor.userId,
            gymId: target.gym_id, branchId: resolvedBranchId, role: target.role,
            tokenFamilyId, newTokenHash: newHash,
            newExpiresAt: new Date(Date.now() + refreshTtl * 1000),
            correlationId: this.tenantContext.getRequestId(),
          }),
        );

        const baseProfile = await this.readRepo.findActiveUserProfile(actor.userId);
        const user = baseProfile
          ? await this.enrichProfileContexts(baseProfile, actor, { gymId: target.gym_id, branchId: resolvedBranchId, role: target.role })
          : { id: actor.userId, name: '', email: '', role: target.role, tenantId: target.gym_id, ...(resolvedBranchId ? { branchId: resolvedBranchId } : {}) };

        freshHolder.payload = { accessToken, refreshToken, user };
        return {
          statusCode: HttpStatus.OK,
          body: { gymId: target.gym_id, branchId: resolvedBranchId, role: target.role },
        };
      },
    );

    if (freshHolder.payload) {
      return { replayed: outcome.replayed, payload: freshHolder.payload };
    }
    throw new BadRequestException({
      message: 'Please retry context switch with a new Idempotency-Key.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: AUTH_SESSION_ERROR_CODES.CONTEXT_EMPTY,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }

  private async loadActiveMemberships(userId: string): Promise<MembershipRow[]> {
    const mds = await this.masterDb.getDataSource();
    return (await mds.query(
      `SELECT m."role", m."gym_id", g."gym_name", g."db_name", m."branch_id", m."perm_version", m."is_primary"
       FROM "auth_user_tenant_memberships" m
       INNER JOIN "platform_gyms" g ON g."id" = m."gym_id"
       WHERE m."user_id" = $1::uuid
         AND m."is_active" = true AND m."deleted_at" IS NULL
         AND g."deleted_at" IS NULL AND g."access_status" = 'ACTIVE'
         AND g."subscription_state" IN ('ACTIVE', 'TRIAL')
       ORDER BY m."is_primary" DESC, m."created_at" ASC`,
      [userId],
    )) as MembershipRow[];
  }

  private async loadAuthorizedBranches(m: MembershipRow, userId: string): Promise<BranchRow[]> {
    if (!this.tenantDbManager || !m.db_name) return [];
    const tds = await this.tenantDbManager.getTenantDataSource(m.db_name).catch(() => null);
    if (!tds) return [];
    if (m.role === UserRole.ADMIN) {
      return (await tds.query(
        `SELECT "id", "name" FROM "branches"
         WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
         ORDER BY "is_primary" DESC, "name" ASC`,
        [m.gym_id],
      )) as BranchRow[];
    }
    const rows = (await tds.query(
      `SELECT DISTINCT b."id", b."name", b."is_primary"
       FROM "branches" b
       WHERE b."gym_id" = $1::uuid AND b."is_active" = true AND b."deleted_at" IS NULL
         AND (
           b."id" = $2::uuid
           OR EXISTS (
             SELECT 1 FROM "branch_staff" bs
             INNER JOIN "staff" s ON s."id" = bs."staff_id" AND s."gym_id" = bs."gym_id"
             WHERE bs."gym_id" = $1::uuid AND bs."branch_id" = b."id"
               AND bs."deleted_at" IS NULL AND s."deleted_at" IS NULL
               AND s."status" = 'ACTIVE' AND s."user_id" = $3::uuid
           )
         )
       ORDER BY b."is_primary" DESC, b."name" ASC`,
      [m.gym_id, m.branch_id ?? null, userId],
    )) as BranchRow[];
    return rows;
  }
}
