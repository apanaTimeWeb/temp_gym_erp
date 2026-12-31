// RESPONSIBILITY: Revokes active ghost impersonation sessions, closes MASTER_DB ledger rows, and restores verified Superadmin cookies (BUG-0255).
// FLOW: AuthGhostCommandController -> exitGhostSession() -> IdempotencyService -> UnitOfWork -> audit/outbox.

import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AppConfigService } from '@/core/config/app-config.service';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4, isUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  AUTH_GHOST_ERROR_CODES,
  AUTH_GHOST_EVENTS,
  AUTH_GHOST_MESSAGES,
} from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-constants/auth-session-ghost-restoration.constants';
import { AuthGhostIdempotencyException } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-exceptions/auth-session-ghost-restoration.exceptions';
import { AuthSessionGhostRestorationMapper } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-mappers/auth-session-ghost-restoration.mapper';

import type { AuthGhostRestoreResult } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-types/auth-session-ghost-restoration.types';
import type { AuthenticatedActor, CompactJwtPayload } from '@/core/types/tenant-context.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

type StoredExitMeta = Record<string, unknown> & {
  impersonationSessionId: string | null;
  endedAt: string;
};

/** Orchestrator owning real ghost-session revocation, ledger closeout, and original-session verification. */
@Injectable()
export class AuthGhostOrchestratorService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly jwtService: JwtService,
    private readonly appConfig: AppConfigService,
  ) {}

  /** Revokes the current ghost session atomically in MASTER_DB and closes its impersonation ledger row. */
  async exitGhostSession(
    actor: AuthenticatedActor | undefined,
    idempotencyKey: string | undefined,
    reason?: string,
    origAccessToken?: string,
  ): Promise<AuthGhostRestoreResult> {
    if (!idempotencyKey || idempotencyKey.trim().length === 0) {
      throw new AuthGhostIdempotencyException(
        AUTH_GHOST_ERROR_CODES.IDEMPOTENCY_REQUIRED,
        'Idempotency-Key header is required to exit ghost login.',
      );
    }
    if (!isUuidV4(idempotencyKey.trim())) {
      throw new AuthGhostIdempotencyException(
        AUTH_GHOST_ERROR_CODES.IDEMPOTENCY_INVALID,
        'Idempotency-Key must be a valid UUIDv4 value.',
      );
    }
    if (!actor || !actor.impersonatedBy) {
      throw new AuthGhostIdempotencyException(
        AUTH_GHOST_ERROR_CODES.NOT_IMPERSONATING,
        'Active session is not an impersonation ghost session.',
      );
    }

    const requestId = this.tenantContext.getRequestId();
    const cleanReason = reason?.trim().slice(0, 200) || 'USER_EXIT';
    const dataSource = await this.masterDb.getDataSource();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const superadminUserId = actor.impersonatedBy;
    AuthSessionGhostRestorationMapper.toDomain(actor.userId, cleanReason);

    const outcome = await this.idempotency.executeOnce<StoredExitMeta>(
      {
        dataSource,
        actorId: superadminUserId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/auth/exit-ghost-login',
        idempotencyKey: idempotencyKey.trim(),
        payload: { ghostSessionId: actor.deviceSessionId, reason: cleanReason },
      },
      async () => {
        const endedAt = new Date();
        const closedId = await this.unitOfWork.execute(dataSource, async (session) => {
          await session.manager.query(
            `UPDATE "auth_device_sessions"
             SET "revoked_at" = COALESCE("revoked_at", $2), "updated_at" = $2
             WHERE "id" = $1::uuid`,
            [actor.deviceSessionId, endedAt],
          );
          const rows = extractReturningRows<{ id: string; target_gym_id: string }>(
            await session.manager.query(
              `UPDATE "platform_impersonation_sessions"
               SET "ended_at" = COALESCE("ended_at", $2),
                   "exit_reason" = COALESCE("exit_reason", $3),
                   "updated_at" = $2
               WHERE "ghost_session_id" = $1::uuid
               RETURNING "id", "target_gym_id"`,
              [actor.deviceSessionId, endedAt, cleanReason],
            ),
          );
          const row = rows[0] ?? null;

          const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
            eventId: generateUuidV4(),
            eventName: AUTH_GHOST_EVENTS.SESSION_RESTORED,
            eventVersion: 1,
            gymId: row?.target_gym_id ?? getCurrentRequestContext()?.tenantScope?.gymId ?? null,
            branchId: null,
            aggregateId: row?.id ?? actor.deviceSessionId,
            correlationId: requestId,
            occurredAt: endedAt,
            payload: {
              impersonationSessionId: row?.id ?? null,
              ghostSessionId: actor.deviceSessionId,
              superadminUserId,
              exitReason: cleanReason,
            } as QueryDeepPartialEntity<Record<string, unknown>>,
            status: OutboxEventStatus.PENDING,
            attempts: 0,
            publishedAt: null,
            lastError: null,
          };
          await session.manager.getRepository(EventsOutboxEntity).insert(outboxPayload);

          const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
            gymId: row?.target_gym_id ?? getCurrentRequestContext()?.tenantScope?.gymId ?? null,
            branchId: null,
            actorId: superadminUserId,
            actorRole: UserRole.SUPERADMIN,
            action: AUTH_GHOST_EVENTS.SESSION_RESTORED,
            entityType: 'platform_impersonation_sessions',
            entityId: row?.id ?? actor.deviceSessionId,
            oldValue: null,
            newValue: {
              ghostSessionId: actor.deviceSessionId,
              exitReason: cleanReason,
            } as QueryDeepPartialEntity<Record<string, unknown>>,
            correlationId: requestId,
            ipAddress,
          };
          await session.manager.getRepository(AuditLogEntity).insert(auditPayload);
          return row?.id ?? null;
        });

        return {
          statusCode: HttpStatus.OK,
          body: { impersonationSessionId: closedId, endedAt: endedAt.toISOString() },
        };
      },
    );

    const canRestoreCookies = await this.canRestoreOriginalSession(
      dataSource,
      superadminUserId,
      origAccessToken,
    );

    return {
      restored: true,
      cookiesRestored: canRestoreCookies,
      impersonationSessionId: outcome.body.impersonationSessionId,
      endedAt: outcome.body.endedAt,
      replayed: outcome.replayed,
      body: {
        success: true,
        message: AUTH_GHOST_MESSAGES.GHOST_RESTORED,
        data: {
          restored: true,
          cookiesRestored: canRestoreCookies,
          impersonationSessionId: outcome.body.impersonationSessionId,
          endedAt: outcome.body.endedAt,
        },
        requestId,
      },
    };
  }

  /** Verifies that the backed-up Superadmin JWT is valid, belongs to actor.impersonatedBy, and is not revoked. */
  private async canRestoreOriginalSession(
    dataSource: { query: (sql: string, params: unknown[]) => Promise<unknown> },
    expectedSuperadminId: string,
    origAccessToken: string | undefined,
  ): Promise<boolean> {
    if (!origAccessToken) return false;
    try {
      const payload = await this.jwtService.verifyAsync<CompactJwtPayload>(origAccessToken, {
        secret: this.appConfig.get('JWT_ACCESS_SECRET'),
      });
      if (payload.sub !== expectedSuperadminId || !payload.deviceSessionId) return false;
      const rows = extractReturningRows<{ ok: number }>(
        await dataSource.query(
          `SELECT 1 AS ok FROM "auth_device_sessions"
           WHERE "id" = $1::uuid AND "user_id" = $2::uuid AND "revoked_at" IS NULL AND "deleted_at" IS NULL
           LIMIT 1`,
          [payload.deviceSessionId, expectedSuperadminId],
        ),
      );
      return rows.length === 1;
    } catch {
      return false;
    }
  }
}
