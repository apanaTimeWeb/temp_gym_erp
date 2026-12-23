// RESPONSIBILITY: Orchestrates /auth/me lookup and /auth/refresh rotation with reuse breach containment (Rules 8B, 52, 83).
// FLOW: Controllers -> Orchestrator -> ReadRepo -> verify JWT & hash -> UnitOfWork (rotate or revoke on reuse).

import { createHash } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AppConfigService } from '@/core/config/app-config.service';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';

import { AUTH_SESSION_ERROR_CODES } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-constants/auth-session-status-refresh-and-restore.constants';
import { AuthSessionRefreshRejectedException } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-exceptions/auth-session-status-refresh-and-restore.exceptions';
import { AuthSessionReadRepository } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-session-read.repository';
import { AuthSessionWriteRepository } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-session-write.repository';

import type {
  AuthSessionPublicUser,
  AuthSessionRefreshPayload,
} from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-types/auth-session-status-refresh-and-restore.types';
import type { CompactJwtPayload } from '@/core/types/tenant-context.types';

/** Orchestrator owning session identity lookup and Rule 52 refresh rotation. */
@Injectable()
export class AuthSessionOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly tenantContext: TenantContextService,
    private readonly jwtService: JwtService,
    private readonly appConfig: AppConfigService,
    private readonly readRepo: AuthSessionReadRepository,
    private readonly writeRepo: AuthSessionWriteRepository,
  ) {}

  /** Returns sanitized active profile for the authenticated actor. */
  async getCurrentUser(userId: string): Promise<AuthSessionPublicUser> {
    const profile = await this.readRepo.findActiveUserProfile(userId);
    if (!profile) {
      throw new AuthSessionRefreshRejectedException(
        AUTH_SESSION_ERROR_CODES.USER_NOT_FOUND,
        'Authenticated user account is no longer active.',
      );
    }
    return profile;
  }

  /** Rotates refresh token atomically; revokes entire device session immediately on token reuse (Rule 52). */
  async refreshSession(rawRefreshToken: string | undefined): Promise<AuthSessionRefreshPayload> {
    if (!rawRefreshToken || rawRefreshToken.trim().length === 0) {
      throw new AuthSessionRefreshRejectedException(
        AUTH_SESSION_ERROR_CODES.REFRESH_MISSING,
        'Refresh token is required.',
      );
    }

    const token = rawRefreshToken.trim();
    try {
      await this.jwtService.verifyAsync(token, {
        secret: this.appConfig.get('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new AuthSessionRefreshRejectedException();
    }

    const hash = createHash('sha256').update(token, 'utf8').digest('hex');
    const stored = await this.readRepo.findRefreshTokenByHash(hash);
    if (!stored || stored.sessionRevokedAt || stored.expiresAt.getTime() <= Date.now()) {
      throw new AuthSessionRefreshRejectedException();
    }

    const dataSource = await this.masterDb.getDataSource();
    if (stored.rotatedAt) {
      // Rule 52 breach-containment: reuse of an already-rotated token revokes the device session!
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

    const newHash = createHash('sha256').update(refreshToken, 'utf8').digest('hex');
    await this.unitOfWork.execute(dataSource, (session) =>
      this.writeRepo.rotateRefreshToken(session.manager, {
        oldTokenId: stored.id,
        sessionId: stored.sessionId,
        tokenFamilyId: stored.tokenFamilyId,
        newTokenHash: newHash,
        newExpiresAt: new Date(Date.now() + refreshTtl * 1000),
      }),
    );

    return { accessToken, refreshToken };
  }
}
