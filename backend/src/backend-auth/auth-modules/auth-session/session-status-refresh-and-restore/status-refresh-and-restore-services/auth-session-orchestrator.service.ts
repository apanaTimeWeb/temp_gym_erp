// RESPONSIBILITY: Orchestrates /auth/me lookup and idempotent /auth/refresh rotation with reuse breach containment (Rules 8B, 52, 83, 103).
// FLOW: Controllers -> Orchestrator -> verify JWT & claims -> IdempotencyService -> ReadRepo -> UnitOfWork (rotate or revoke on reuse).

import { createHash } from 'node:crypto';

import { ForbiddenException, HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AppConfigService } from '@/core/config/app-config.service';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { AUTH_SESSION_ERROR_CODES } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-constants/auth-session-status-refresh-and-restore.constants';
import { AuthSessionRefreshRejectedException } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-exceptions/auth-session-status-refresh-and-restore.exceptions';
import { AuthSessionReadRepository } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-session-read.repository';
import { AuthSessionWriteRepository } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-session-write.repository';

import type {
  AuthSessionPublicUser,
  AuthSessionRefreshCommandResult,
  AuthSessionRefreshPayload,
  StoredRefreshTokenRow,
} from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-types/auth-session-status-refresh-and-restore.types';
import type { AuthenticatedActor, CompactJwtPayload } from '@/core/types/tenant-context.types';

interface RefreshJwtClaims {
  sub?: unknown;
  deviceSessionId?: unknown;
}

/** Non-secret metadata stored in idempotency_keys.response_body (ZERO raw tokens persisted — Rule 52). */
type StoredRefreshIdempotencyMeta = Record<string, unknown> & {
  sessionId: string;
  userId: string;
};

/** Orchestrator owning session identity lookup, Rule 52 refresh rotation, and Rule 103 replay safety. */
@Injectable()
export class AuthSessionOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly jwtService: JwtService,
    private readonly appConfig: AppConfigService,
    private readonly readRepo: AuthSessionReadRepository,
    private readonly writeRepo: AuthSessionWriteRepository,
  ) {}

  /** Returns sanitized active profile for the authenticated actor (including server-verified ghost metadata for F-007). */
  async getCurrentUser(
    userId: string,
    actor?: AuthenticatedActor,
  ): Promise<AuthSessionPublicUser> {
    const profile = await this.readRepo.findActiveUserProfile(userId);
    if (!profile) {
      throw new AuthSessionRefreshRejectedException(
        AUTH_SESSION_ERROR_CODES.USER_NOT_FOUND,
        'Authenticated user account is no longer active.',
      );
    }
    if (actor?.impersonatedBy) {
      const meta = await this.readRepo.findActiveImpersonationMeta?.(actor.deviceSessionId);
      return {
        ...profile,
        isGhost: true,
        ...(meta
          ? {
              tenantId: meta.targetGymId,
              ghostGymName: meta.gymName,
              ghostGymCode: meta.gymCode,
              impersonationSessionId: meta.impersonationSessionId,
            }
          : {}),
      };
    }
    return profile;
  }

  /** Rotates refresh token idempotently; revokes entire device session immediately on token reuse (Rule 52). */
  async refreshSession(
    rawRefreshToken: string | undefined,
    idempotencyKey: string | undefined,
  ): Promise<AuthSessionRefreshCommandResult> {
    if (!rawRefreshToken || rawRefreshToken.trim().length === 0) {
      throw new AuthSessionRefreshRejectedException(
        AUTH_SESSION_ERROR_CODES.REFRESH_MISSING,
        'Refresh token is required.',
      );
    }

    const token = rawRefreshToken.trim();
    const claims = await this.verifyRefreshJwt(token);
    const hash = createHash('sha256').update(token, 'utf8').digest('hex');
    const dataSource = await this.masterDb.getDataSource();
    const freshHolder: { pair: AuthSessionRefreshPayload | null } = { pair: null };

    const outcome = await this.idempotency.executeOnce<StoredRefreshIdempotencyMeta>(
      {
        dataSource,
        actorId: claims.sub,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/auth/refresh',
        idempotencyKey,
        payload: { tokenHash: hash },
      },
      async () => {
        const stored = await this.loadBoundTokenRecord(hash, claims);
        if (stored.rotatedAt) {
          // Rule 52 breach-containment: reuse of an already-rotated token with a new key revokes session!
          await this.unitOfWork.execute(dataSource, (session) =>
            this.writeRepo.revokeOnTokenReuse(session.manager, {
              tokenId: stored.id,
              sessionId: stored.sessionId,
              userId: stored.userId,
              role: stored.role,
              gymId: stored.gymId,
              correlationId: this.tenantContext.getRequestId(),
            }),
          );
          throw new AuthSessionRefreshRejectedException(
            AUTH_SESSION_ERROR_CODES.REFRESH_REJECTED,
            'Refresh token reuse detected. Session has been revoked.',
          );
        }

        const signed = await this.signRotatedPair(stored);
        await this.unitOfWork.execute(dataSource, (session) =>
          this.writeRepo.rotateRefreshToken(session.manager, {
            oldTokenId: stored.id,
            sessionId: stored.sessionId,
            tokenFamilyId: stored.tokenFamilyId,
            newTokenHash: signed.newHash,
            newExpiresAt: signed.newExpiresAt,
          }),
        );

        freshHolder.pair = signed.pair;
        return {
          statusCode: HttpStatus.OK,
          body: { sessionId: stored.sessionId, userId: stored.userId },
        };
      },
    );

    if (!outcome.replayed && freshHolder.pair) {
      return { replayed: false, payload: freshHolder.pair };
    }

    const stored = await this.loadBoundTokenRecord(hash, claims);
    if (stored.reusedAt || stored.sessionId !== outcome.body.sessionId) {
      throw new AuthSessionRefreshRejectedException();
    }
    if (stored.gymId && !(await this.readRepo.isTenantGymActive(stored.gymId))) {
      throw new ForbiddenException({
        message: 'Tenant workspace is suspended, expired, or unavailable.',
        error: ERROR_CATEGORIES.FORBIDDEN,
        errorCode: CORE_ERROR_CODES.TENANT_ACCESS_DENIED,
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
    const signed = await this.signRotatedPair(stored);
    const inserted = await this.unitOfWork.execute(dataSource, (session) =>
      this.writeRepo.insertReplayRefreshToken(session.manager, {
        sessionId: stored.sessionId,
        tokenFamilyId: stored.tokenFamilyId,
        newTokenHash: signed.newHash,
        newExpiresAt: signed.newExpiresAt,
      }),
    );
    if (!inserted) {
      throw new AuthSessionRefreshRejectedException();
    }
    return { replayed: true, payload: signed.pair };
  }

  private async verifyRefreshJwt(token: string): Promise<{ sub: string; deviceSessionId: string }> {
    try {
      const decoded = await this.jwtService.verifyAsync<RefreshJwtClaims>(token, {
        secret: this.appConfig.get('JWT_REFRESH_SECRET'),
      });
      if (typeof decoded.sub !== 'string' || typeof decoded.deviceSessionId !== 'string') {
        throw new AuthSessionRefreshRejectedException();
      }
      return { sub: decoded.sub, deviceSessionId: decoded.deviceSessionId };
    } catch {
      throw new AuthSessionRefreshRejectedException();
    }
  }

  private async loadBoundTokenRecord(
    tokenHash: string,
    claims: { sub: string; deviceSessionId: string },
  ): Promise<StoredRefreshTokenRow> {
    const stored = await this.readRepo.findRefreshTokenByHash(tokenHash);
    if (
      !stored ||
      stored.sessionRevokedAt ||
      stored.expiresAt.getTime() <= Date.now() ||
      stored.userId !== claims.sub ||
      stored.sessionId !== claims.deviceSessionId
    ) {
      throw new AuthSessionRefreshRejectedException();
    }
    if (stored.gymId && !(await this.readRepo.isTenantGymActive(stored.gymId))) {
      throw new ForbiddenException({
        message: 'Tenant workspace is suspended, expired, or unavailable.',
        error: ERROR_CATEGORIES.FORBIDDEN,
        errorCode: CORE_ERROR_CODES.TENANT_ACCESS_DENIED,
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
    return stored;
  }

  private async signRotatedPair(stored: StoredRefreshTokenRow): Promise<{
    pair: AuthSessionRefreshPayload;
    newHash: string;
    newExpiresAt: Date;
  }> {
    const accessClaims: CompactJwtPayload = {
      sub: stored.userId,
      role: stored.role,
      deviceSessionId: stored.sessionId,
      permVersion: stored.permVersion,
      ...(stored.gymId ? { gymId: stored.gymId } : {}),
      ...(stored.branchId ? { branchId: stored.branchId } : {}),
    };
    const refreshTtl = this.appConfig.get('JWT_REFRESH_EXPIRES_SECONDS');
    const accessToken = await this.jwtService.signAsync(accessClaims, {
      secret: this.appConfig.get('JWT_ACCESS_SECRET'),
      expiresIn: this.appConfig.get('JWT_ACCESS_EXPIRES_SECONDS'),
    });
    const refreshToken = await this.jwtService.signAsync(
      {
        sub: stored.userId,
        deviceSessionId: stored.sessionId,
        tokenFamilyId: stored.tokenFamilyId,
        jti: generateUuidV4(),
      },
      { secret: this.appConfig.get('JWT_REFRESH_SECRET'), expiresIn: refreshTtl },
    );
    return {
      pair: { accessToken, refreshToken },
      newHash: createHash('sha256').update(refreshToken, 'utf8').digest('hex'),
      newExpiresAt: new Date(Date.now() + refreshTtl * 1000),
    };
  }
}
