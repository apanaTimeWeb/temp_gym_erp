// RESPONSIBILITY: Orchestrates credential login, brute-force lockout, compact JWT issuance, session creation & outbox (Rules 8B, 52, 54, 83).
// FLOW: LoginCommandController -> Orchestrator -> Lockout -> ReadRepo -> Crypto -> UnitOfWork (session + refresh hash + outbox).

import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AppConfigService } from '@/core/config/app-config.service';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { normalizeEmail } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';

import {
  AuthLoginAccountInactiveException,
  AuthLoginAccountLockedException,
  AuthLoginInvalidCredentialsException,
} from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-exceptions/auth-login-credentials-and-demo-access.exceptions';
import { AuthLoginUserMapper } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-mappers/auth-login-user.mapper';
import { AuthLoginReadRepository } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-login-read.repository';
import { AuthLoginWriteRepository } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-login-write.repository';
import { AuthLoginCryptoService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-crypto.service';
import { AuthLoginLockoutService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-lockout.service';

import type { AuthLoginCredentialsDto } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-dto/auth-login-credentials.dto';
import type { AuthLoginResponsePayload } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-types/auth-login-credentials-and-demo-access.types';
import type { CompactJwtPayload } from '@/core/types/tenant-context.types';

/** Orchestrator owning credential login and atomic MASTER_DB session issuance (Rule 52). */
@Injectable()
export class AuthLoginOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly tenantContext: TenantContextService,
    private readonly jwtService: JwtService,
    private readonly appConfig: AppConfigService,
    private readonly readRepo: AuthLoginReadRepository,
    private readonly writeRepo: AuthLoginWriteRepository,
    private readonly cryptoService: AuthLoginCryptoService,
    private readonly lockoutService: AuthLoginLockoutService,
  ) {}

  /** Authenticates user credentials and issues short-lived compact JWT + rotating refresh token. */
  async login(dto: AuthLoginCredentialsDto): Promise<AuthLoginResponsePayload> {
    const email = normalizeEmail(dto.email);
    if (await this.lockoutService.isLocked(email)) {
      throw new AuthLoginAccountLockedException();
    }

    const user = await this.readRepo.findCredentialsByEmail(email);
    const valid = user
      ? await this.cryptoService.verifyPassword(dto.password, user.passwordHash)
      : false;
    if (!user || !valid) {
      await this.lockoutService.recordFailure(email);
      throw new AuthLoginInvalidCredentialsException();
    }

    const primary = user.memberships[0];
    if (!user.isActive || !primary) {
      throw new AuthLoginAccountInactiveException();
    }

    await this.lockoutService.reset(email);
    const sessionId = generateUuidV4();
    const tokenFamilyId = generateUuidV4();
    const claims: CompactJwtPayload = {
      sub: user.id,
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
      { sub: user.id, deviceSessionId: sessionId, tokenFamilyId, jti: generateUuidV4() },
      { secret: this.appConfig.get('JWT_REFRESH_SECRET'), expiresIn: refreshTtl },
    );

    const ctx = getCurrentRequestContext();
    const dataSource = await this.masterDb.getDataSource();
    await this.unitOfWork.execute(dataSource, async (session) => {
      await this.writeRepo.createSessionWithRefreshToken(session.manager, {
        sessionId,
        userId: user.id,
        tokenFamilyId,
        refreshTokenHash: this.cryptoService.hashToken(refreshToken),
        refreshExpiresAt: new Date(Date.now() + refreshTtl * 1000),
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

    return { accessToken, refreshToken, user: AuthLoginUserMapper.toPublicUser(user, primary) };
  }
}
