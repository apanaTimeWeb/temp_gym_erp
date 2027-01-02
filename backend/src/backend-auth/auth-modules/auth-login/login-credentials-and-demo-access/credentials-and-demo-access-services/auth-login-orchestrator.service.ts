// RESPONSIBILITY: Orchestrates idempotent credential login, lockout, timing-safe JWT issuance, session & outbox (Rules 8B, 52, 54, 83, 103).
// FLOW: LoginCommandController -> Orchestrator -> Lockout -> IdempotencyService -> ReadRepo/Crypto -> UnitOfWork.

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AppConfigService } from '@/core/config/app-config.service';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { normalizeEmail } from '@/core/utils/sanitization.utils';
import { verifyTotpCode } from '@/core/utils/totp.utils';
import { computePayloadHash, generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  AuthLoginAccountInactiveException,
  AuthLoginAccountLockedException,
  AuthLoginInvalidCredentialsException,
  AuthLoginMfaRequiredException,
} from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-exceptions/auth-login-credentials-and-demo-access.exceptions';
import { AuthLoginUserMapper } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-mappers/auth-login-user.mapper';
import { AuthLoginReadRepository } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-login-read.repository';
import { AuthLoginWriteRepository } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-login-write.repository';
import { AuthLoginCryptoService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-crypto.service';
import { AuthLoginLockoutService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-lockout.service';

import type { AuthLoginCredentialsDto } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-dto/auth-login-credentials.dto';
import type {
  AuthLoginCommandResult,
  AuthLoginPublicUser,
  AuthUserCredentialRecord,
  AuthUserMembershipProjection,
} from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-types/auth-login-credentials-and-demo-access.types';
import type { CompactJwtPayload } from '@/core/types/tenant-context.types';

/** Constant scrypt hash used solely to equalize latency when email is unknown (anti-enumeration). */
const DUMMY_SCRYPT_HASH = `scrypt$${Buffer.alloc(16, 1).toString('base64')}$${Buffer.alloc(64, 2).toString('base64')}`;

/** Non-secret metadata stored in idempotency_keys.response_body (ZERO raw tokens persisted — Rule 52). */
type StoredLoginIdempotencyMeta = Record<string, unknown> & {
  sessionId: string;
  user: AuthLoginPublicUser;
};

/** Orchestrator owning credential login, Rule 103 idempotency, and atomic MASTER_DB session issuance. */
@Injectable()
export class AuthLoginOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly jwtService: JwtService,
    private readonly appConfig: AppConfigService,
    private readonly readRepo: AuthLoginReadRepository,
    private readonly writeRepo: AuthLoginWriteRepository,
    private readonly cryptoService: AuthLoginCryptoService,
    private readonly lockoutService: AuthLoginLockoutService,
    @Optional() private readonly encryption?: AesEncryptionService,
  ) {}

  /** Authenticates user credentials idempotently and returns compact JWT + rotating refresh token. */
  async login(
    dto: AuthLoginCredentialsDto,
    idempotencyKey: string | undefined,
  ): Promise<AuthLoginCommandResult> {
    const email = normalizeEmail(dto.email);
    if (await this.lockoutService.isLocked(email)) {
      throw new AuthLoginAccountLockedException();
    }

    const dataSource = await this.masterDb.getDataSource();
    const credentialDigest = this.cryptoService.hashToken(`${email}\u0000${dto.password}`);
    const freshHolder: { tokens: { accessToken: string; refreshToken: string } | null } = {
      tokens: null,
    };

    const outcome = await this.idempotency.executeOnce<StoredLoginIdempotencyMeta>(
      {
        dataSource,
        actorId: 'auth-anonymous-login',
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/auth/login',
        idempotencyKey,
        payload: { email, credentialDigest },
      },
      async () => {
        const { user, primary } = await this.verifyActiveUser(email, dto.password, true, dto.totpCode);
        await this.lockoutService.reset(email);
        const sessionId = generateUuidV4();
        const tokenFamilyId = generateUuidV4();
        const pair = await this.signTokenPair(user.id, primary, sessionId, tokenFamilyId);
        const ctx = getCurrentRequestContext();

        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.createSessionWithRefreshToken(session.manager, {
            sessionId,
            userId: user.id,
            tokenFamilyId,
            refreshTokenHash: this.cryptoService.hashToken(pair.refreshToken),
            refreshExpiresAt: new Date(Date.now() + pair.refreshTtl * 1000),
            platform: ctx?.client.platform,
            appVersion: ctx?.client.appVersion,
            ipAddress: ctx?.client.ipAddress,
          });
          await this.writeRepo.recordSessionCreated(session.manager, {
            userId: user.id,
            role: primary.role,
            gymId: primary.gymId,
            sessionId,
            correlationId: this.tenantContext.getRequestId(),
            ipAddress: ctx?.client.ipAddress,
          });
        });

        freshHolder.tokens = { accessToken: pair.accessToken, refreshToken: pair.refreshToken };
        return {
          statusCode: HttpStatus.OK,
          body: {
            sessionId,
            user: AuthLoginUserMapper.toPublicUser(user, primary),
          },
        };
      },
    );

    if (!outcome.replayed && freshHolder.tokens) {
      return {
        replayed: false,
        payload: {
          accessToken: freshHolder.tokens.accessToken,
          refreshToken: freshHolder.tokens.refreshToken,
          user: outcome.body.user,
        },
      };
    }

    const sessionId = outcome.body.sessionId;
    if (typeof sessionId !== 'string' || !(await this.readRepo.isSessionActive(sessionId))) {
      throw new AuthLoginInvalidCredentialsException();
    }
    const { user, primary } = await this.verifyActiveUser(email, dto.password, false, dto.totpCode);
    const tokenFamilyId = generateUuidV4();
    const pair = await this.signTokenPair(user.id, primary, sessionId, tokenFamilyId);

    const inserted = await this.unitOfWork.execute(dataSource, (session) =>
      this.writeRepo.insertRefreshTokenForSession(session.manager, {
        sessionId,
        tokenFamilyId,
        refreshTokenHash: this.cryptoService.hashToken(pair.refreshToken),
        refreshExpiresAt: new Date(Date.now() + pair.refreshTtl * 1000),
      }),
    );
    if (!inserted) {
      throw new AuthLoginInvalidCredentialsException();
    }

    return {
      replayed: true,
      payload: {
        accessToken: pair.accessToken,
        refreshToken: pair.refreshToken,
        user: AuthLoginUserMapper.toPublicUser(user, primary),
      },
    };
  }

  private async verifyActiveUser(
    email: string,
    password: string,
    recordFailures: boolean,
    totpCode?: string,
  ): Promise<{ user: AuthUserCredentialRecord; primary: AuthUserMembershipProjection }> {
    const user = await this.readRepo.findCredentialsByEmail(email);
    const valid = await this.cryptoService.verifyPassword(
      password,
      user ? user.passwordHash : DUMMY_SCRYPT_HASH,
    );
    if (!user || !valid) {
      if (recordFailures) {
        const justLocked = await this.lockoutService.recordFailure(email);
        if (justLocked) {
          await this.emitLockoutAudit(email, user);
        }
      }
      throw new AuthLoginInvalidCredentialsException();
    }

    const primary = user.memberships[0];
    if (!user.isActive || !primary) {
      throw new AuthLoginAccountInactiveException();
    }
    if (primary.gymId && !(await this.readRepo.isTenantGymActive(primary.gymId))) {
      throw new AuthLoginAccountInactiveException();
    }
    if (user.mfaEnabled) {
      const secret =
        user.mfaSecretEncrypted && this.encryption
          ? this.encryption.decrypt(user.mfaSecretEncrypted)
          : null;
      if (!secret || !verifyTotpCode(secret, totpCode)) {
        throw new AuthLoginMfaRequiredException();
      }
    }
    return { user, primary };
  }

  private async emitLockoutAudit(
    email: string,
    user: AuthUserCredentialRecord | null,
  ): Promise<void> {
    const ctx = getCurrentRequestContext();
    const primary = user?.memberships[0] ?? null;
    const dataSource = await this.masterDb.getDataSource();
    await this.unitOfWork.execute(dataSource, (session) =>
      this.writeRepo.recordAccountLocked(session.manager, {
        userId: user?.id ?? null,
        emailHash: computePayloadHash(email),
        role: primary?.role ?? null,
        gymId: primary?.gymId ?? null,
        correlationId: this.tenantContext.getRequestId(),
        ipAddress: ctx?.client.ipAddress,
      }),
    );
  }

  private async signTokenPair(
    userId: string,
    primary: AuthUserMembershipProjection,
    sessionId: string,
    tokenFamilyId: string,
  ): Promise<{ accessToken: string; refreshToken: string; refreshTtl: number }> {
    const claims: CompactJwtPayload = {
      sub: userId,
      role: primary.role,
      deviceSessionId: sessionId,
      permVersion: primary.permVersion,
      ...(primary.gymId ? { gymId: primary.gymId } : {}),
      ...(primary.branchId ? { branchId: primary.branchId } : {}),
    };
    const accessToken = await this.jwtService.signAsync(claims, {
      secret: this.appConfig.get('JWT_ACCESS_SECRET'),
      expiresIn: this.appConfig.get('JWT_ACCESS_EXPIRES_SECONDS'),
    });
    const refreshTtl = this.appConfig.get('JWT_REFRESH_EXPIRES_SECONDS');
    const refreshToken = await this.jwtService.signAsync(
      { sub: userId, deviceSessionId: sessionId, tokenFamilyId, jti: generateUuidV4() },
      { secret: this.appConfig.get('JWT_REFRESH_SECRET'), expiresIn: refreshTtl },
    );
    return { accessToken, refreshToken, refreshTtl };
  }
}
