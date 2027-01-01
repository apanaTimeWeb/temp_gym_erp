// RESPONSIBILITY: Orchestrates idempotent, signature-verified logout session revocation with outbox & audit (Rules 8A.1, 8B, 52, 103).
// FLOW: LogoutCommandController -> Orchestrator -> verify JWT signature -> IdempotencyService -> UnitOfWork -> WriteRepo.

import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AppConfigService } from '@/core/config/app-config.service';
import { HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { AUTH_LOGOUT_MESSAGES } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-constants/auth-logout-session-termination.constants';
import { AuthLogoutSessionTerminationMapper } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-mappers/auth-logout-session-termination.mapper';
import { AuthLogoutWriteRepository } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-repositories/auth-logout-write.repository';

import type {
  AuthLogoutCommandResult,
  VerifiedLogoutTarget,
} from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-types/auth-logout-session-termination.types';
import type { UserRole } from '@/core/constants/auth.roles.constants';

interface LogoutJwtClaims {
  sub?: unknown;
  deviceSessionId?: unknown;
  role?: unknown;
  gymId?: unknown;
}

/** Orchestrator owning cryptographically verified, idempotent session termination (Rule 52). */
@Injectable()
export class AuthLogoutOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly jwtService: JwtService,
    private readonly appConfig: AppConfigService,
    private readonly writeRepo: AuthLogoutWriteRepository,
  ) {}

  /** Verifies access/refresh token signatures, revokes session atomically, and returns data: null envelope. */
  async logout(input: {
    authorizationHeader?: string;
    refreshToken?: string;
    idempotencyKey?: string;
  }): Promise<AuthLogoutCommandResult> {
    const requestId = this.tenantContext.getRequestId();
    const target = await this.resolveVerifiedTarget(input.authorizationHeader, input.refreshToken);
    const dataSource = await this.masterDb.getDataSource();
    const ctx = getCurrentRequestContext();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: target?.userId ?? 'auth-anonymous-logout',
        tenantScope: target?.gymId ?? 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/auth/logout',
        idempotencyKey: input.idempotencyKey,
        payload: { sessionId: target?.sessionId ?? null, userId: target?.userId ?? null },
      },
      async () => {
        if (target) {
          const revoked = await this.unitOfWork.execute(dataSource, (session) =>
            this.writeRepo.revokeSession(session.manager, {
              sessionId: target.sessionId,
              userId: target.userId,
              actorRole: target.role ?? 'UNKNOWN',
              gymId: target.gymId,
              correlationId: requestId,
              ipAddress: ctx?.client.ipAddress ?? null,
            }),
          );
          AuthLogoutSessionTerminationMapper.toDomain(target.sessionId, revoked);
        }

        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: AUTH_LOGOUT_MESSAGES.LOGOUT_SUCCESS,
            data: null,
            requestId,
          },
        };
      },
    );
  }

  private async resolveVerifiedTarget(
    authorizationHeader?: string,
    refreshToken?: string,
  ): Promise<VerifiedLogoutTarget | null> {
    const bearer = authorizationHeader?.startsWith(HTTP_HEADERS.BEARER_PREFIX)
      ? authorizationHeader.slice(HTTP_HEADERS.BEARER_PREFIX.length).trim()
      : undefined;

    if (bearer) {
      const target = await this.tryVerifyToken(
        bearer,
        this.appConfig.get('JWT_ACCESS_SECRET'),
        true,
      );
      if (target) {
        return target;
      }
    }

    if (refreshToken && refreshToken.trim().length > 0) {
      return this.tryVerifyToken(
        refreshToken.trim(),
        this.appConfig.get('JWT_REFRESH_SECRET'),
        false,
      );
    }

    return null;
  }

  private async tryVerifyToken(
    token: string,
    secret: string,
    ignoreExpiration: boolean,
  ): Promise<VerifiedLogoutTarget | null> {
    try {
      const claims = await this.jwtService.verifyAsync<LogoutJwtClaims>(token, {
        secret,
        ignoreExpiration,
      });
      if (typeof claims.sub !== 'string' || typeof claims.deviceSessionId !== 'string') {
        return null;
      }
      return {
        userId: claims.sub,
        sessionId: claims.deviceSessionId,
        role: typeof claims.role === 'string' ? (claims.role as UserRole) : null,
        gymId: typeof claims.gymId === 'string' ? claims.gymId : null,
      };
    } catch {
      return null;
    }
  }
}
