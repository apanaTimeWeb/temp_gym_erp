// RESPONSIBILITY: Mints short-lived audited impersonation JWTs backed by MASTER_DB.platform_impersonation_sessions (BUG-0255, Rules 39, 52, 103).
// FLOW: SuperadminGymsCommandController -> startImpersonation() -> IdempotencyService -> UnitOfWork -> signed ghost JWT (no refresh token).

import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AppConfigService } from '@/core/config/app-config.service';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  SUPERADMIN_GYMS_EVENTS,
  SUPERADMIN_IMPERSONATION_TTL_SECONDS,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';
import {
  SuperadminGymAdminNotFoundException,
  SuperadminGymImpersonationExpiredException,
  SuperadminGymNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-exceptions/superadmin-gyms-directory.exceptions';
import { SuperadminGymsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-read.repository';
import { SuperadminGymsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-write.repository';

import type { AuthenticatedActor, CompactJwtPayload } from '@/core/types/tenant-context.types';

/** Non-secret metadata persisted in idempotency_keys.response_body (ZERO raw tokens stored — Rule 52). */
type StoredImpersonationMeta = Record<string, unknown> & {
  impersonationSessionId: string;
  ghostSessionId: string;
  targetAdminUserId: string;
  targetAdminEmail: string;
  targetAdminName: string;
  permVersion: number;
  gymId: string;
  gymName: string;
  gymCode: string;
  branchId: string | null;
  expiresAt: string;
};

/** Wire payload returned by POST /api/v1/superadmin/gyms/:gymId/impersonate. */
export interface ImpersonationStartPayload {
  readonly token: string;
  readonly impersonationSessionId: string;
  readonly gymId: string;
  readonly gymName: string;
  readonly gymCode: string;
  readonly expiresAt: string;
  readonly ghostUser: {
    readonly id: string;
    readonly name: string;
    readonly email: string;
    readonly role: UserRole.ADMIN;
    readonly tenantId: string;
    readonly gymName: string;
    readonly gymCode: string;
    readonly isGhost: true;
    readonly impersonationSessionId: string;
  };
}

/** Issues short-lived, revocable, audited ghost-login sessions scoped strictly to the target gym's active ADMIN. */
@Injectable()
export class SuperadminGymImpersonationService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly jwtService: JwtService,
    private readonly appConfig: AppConfigService,
    private readonly readRepo: SuperadminGymsReadRepository,
    private readonly writeRepo: SuperadminGymsWriteRepository,
  ) {}

  /** Starts an audited, 15-minute non-renewable impersonation session for the target gym's primary active ADMIN. */
  async startImpersonation(
    actor: AuthenticatedActor,
    gymId: string,
    idempotencyKey: string | undefined,
    reason?: string,
  ): Promise<{
    statusCode: number;
    replayed: boolean;
    body: {
      success: true;
      message: string;
      data: ImpersonationStartPayload;
      requestId: string;
    };
  }> {
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const cleanReason = reason?.trim().slice(0, 200) || null;
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;

    const outcome = await this.idempotency.executeOnce<StoredImpersonationMeta>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `POST /api/v1/superadmin/gyms/${gymId}/impersonate`,
        idempotencyKey,
        payload: { gymId, reason: cleanReason },
      },
      async () => {
        const gym = await this.readRepo.findActiveById(gymId);
        if (!gym) throw new SuperadminGymNotFoundException(gymId);

        const adminRows = extractReturningRows<{
          id: string;
          email: string;
          full_name: string;
          branch_id: string | null;
          perm_version: number;
        }>(
          await dataSource.query(
            `SELECT u."id", u."email", u."full_name", m."branch_id", m."perm_version"
             FROM "auth_user_tenant_memberships" m
             JOIN "users" u ON u."id" = m."user_id"
             WHERE m."gym_id" = $1::uuid
               AND m."role" = 'ADMIN'
               AND m."is_active" = true
               AND m."deleted_at" IS NULL
               AND u."is_active" = true
               AND u."deleted_at" IS NULL
             ORDER BY m."is_primary" DESC, m."created_at" ASC
             LIMIT 1`,
            [gymId],
          ),
        );
        const targetAdmin = adminRows[0];
        if (!targetAdmin) {
          throw new SuperadminGymAdminNotFoundException(gymId);
        }

        const impersonationSessionId = generateUuidV4();
        const ghostSessionId = generateUuidV4();
        const startedAt = new Date();
        const expiresAt = new Date(
          startedAt.getTime() + SUPERADMIN_IMPERSONATION_TTL_SECONDS * 1000,
        );

        await this.unitOfWork.execute(dataSource, async (session) => {
          await session.manager.query(
            `INSERT INTO "auth_device_sessions" ("id", "user_id", "platform", "app_version", "ip_address")
             VALUES ($1::uuid, $2::uuid, 'WEB_GHOST', 'impersonation', $3)`,
            [ghostSessionId, targetAdmin.id, ipAddress],
          );
          await session.manager.query(
            `INSERT INTO "platform_impersonation_sessions" (
               "id", "superadmin_user_id", "superadmin_session_id", "target_gym_id",
               "target_admin_user_id", "ghost_session_id", "reason", "started_at", "expires_at", "ip_address"
             ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7, $8, $9, $10)`,
            [
              impersonationSessionId,
              actor.userId,
              actor.deviceSessionId,
              gym.id,
              targetAdmin.id,
              ghostSessionId,
              cleanReason,
              startedAt,
              expiresAt,
              ipAddress,
            ],
          );
          await this.writeRepo.appendLifecycleEvent(session.manager, {
            gymId: gym.id,
            eventType: 'IMPERSONATED',
            fromValue: gym.accessStatus,
            toValue: 'GHOST_SESSION_STARTED',
            reason: cleanReason ?? 'Superadmin support impersonation',
            note: `session=${impersonationSessionId}`,
            actorId: actor.userId,
            actorName: actor.role,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_GYMS_EVENTS.IMPERSONATION_REQUESTED,
            gymId: gym.id,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: {
              impersonationSessionId,
              ghostSessionId,
              targetAdminUserId: targetAdmin.id,
              expiresAt: expiresAt.toISOString(),
            },
          });
        });

        return {
          statusCode: HttpStatus.OK,
          body: {
            impersonationSessionId,
            ghostSessionId,
            targetAdminUserId: targetAdmin.id,
            targetAdminEmail: targetAdmin.email,
            targetAdminName: targetAdmin.full_name,
            permVersion: Number(targetAdmin.perm_version ?? 1),
            gymId: gym.id,
            gymName: gym.gymName,
            gymCode: gym.code,
            branchId: targetAdmin.branch_id ?? null,
            expiresAt: expiresAt.toISOString(),
          },
        };
      },
    );

    const meta = outcome.body;
    // F-002: Never re-mint a fresh JWT on idempotent replay if the ghost session is already ended or expired.
    if (outcome.replayed) {
      const activeRows = extractReturningRows<{ ok: number }>(
        await dataSource.query(
          `SELECT 1 AS ok FROM "platform_impersonation_sessions"
           WHERE "id" = $1::uuid
             AND "superadmin_user_id" = $2::uuid
             AND "ended_at" IS NULL
             AND "expires_at" > now()
           LIMIT 1`,
          [meta.impersonationSessionId, actor.userId],
        ),
      );
      if (activeRows.length !== 1) {
        throw new SuperadminGymImpersonationExpiredException();
      }
    }
    const claims: CompactJwtPayload = {
      sub: meta.targetAdminUserId,
      role: UserRole.ADMIN,
      deviceSessionId: meta.ghostSessionId,
      permVersion: meta.permVersion,
      gymId: meta.gymId,
      ...(meta.branchId ? { branchId: meta.branchId } : {}),
      impersonatedBy: actor.userId,
    };
    const token = await this.jwtService.signAsync(claims, {
      secret: this.appConfig.get('JWT_ACCESS_SECRET'),
      expiresIn: SUPERADMIN_IMPERSONATION_TTL_SECONDS,
    });

    return {
      statusCode: HttpStatus.OK,
      replayed: outcome.replayed,
      body: {
        success: true,
        message: 'Ghost-login impersonation session started.',
        data: {
          token,
          impersonationSessionId: meta.impersonationSessionId,
          gymId: meta.gymId,
          gymName: meta.gymName,
          gymCode: meta.gymCode,
          expiresAt: meta.expiresAt,
          ghostUser: {
            id: meta.targetAdminUserId,
            name: meta.targetAdminName,
            email: meta.targetAdminEmail,
            role: UserRole.ADMIN,
            tenantId: meta.gymId,
            gymName: meta.gymName,
            gymCode: meta.gymCode,
            isGhost: true,
            impersonationSessionId: meta.impersonationSessionId,
          },
        },
        requestId,
      },
    };
  }
}
