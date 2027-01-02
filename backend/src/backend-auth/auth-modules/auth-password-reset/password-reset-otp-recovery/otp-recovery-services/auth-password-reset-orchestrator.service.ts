// RESPONSIBILITY: Orchestrates durable PostgreSQL 3-step OTP password reset with zero RAM maps, uniform non-enumeration, and atomic session/token revocation (Rules 03, 0A.2, 8A.1, 22, 52).
// FLOW: CommandController -> Orchestrator -> ReadRepo / UnitOfWork(WriteRepo) -> EmailDeliveryService (outside TX).

import { Injectable, Logger } from '@nestjs/common';

import { AppConfigService } from '@/core/config/app-config.service';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { EmailDeliveryService } from '@/infrastructure/email/email-delivery.service';

import {
  AUTH_PASSWORD_RESET_MESSAGES,
  AUTH_PASSWORD_RESET_POLICY,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-constants/auth-password-reset-otp-recovery.constants';
import {
  hasExceededOtpAttempts,
  isChallengeInactive,
  resolveConfiguredTransport,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-domain/auth-password-reset-otp-recovery.domain';
import {
  AuthPasswordResetOtpInvalidException,
  AuthPasswordResetTokenInvalidException,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-exceptions/auth-password-reset-otp-recovery.exceptions';
import { AuthPasswordResetOtpRecoveryMapper } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-mappers/auth-password-reset-otp-recovery.mapper';
import { AuthPasswordResetReadRepository } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-repositories/auth-password-reset-read.repository';
import { AuthPasswordResetWriteRepository } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-repositories/auth-password-reset-write.repository';
import { AuthPasswordResetCryptoService } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-services/auth-password-reset-crypto.service';

import type {
  PasswordResetRequestPayload,
  PasswordResetVerifyPayload,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-types/auth-password-reset-otp-recovery.types';
import type { ApiSuccess } from '@/core/types/api-response.types';

/** Orchestrator owning non-enumerating OTP issuance, verification, and atomic password reset. */
@Injectable()
export class AuthPasswordResetOrchestratorService {
  private readonly logger = new Logger(AuthPasswordResetOrchestratorService.name);

  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly tenantContext: TenantContextService,
    private readonly emailDelivery: EmailDeliveryService,
    private readonly appConfig: AppConfigService,
    private readonly crypto: AuthPasswordResetCryptoService,
    private readonly readRepo: AuthPasswordResetReadRepository,
    private readonly writeRepo: AuthPasswordResetWriteRepository,
  ) {}

  /** Issues a hashed OTP challenge durably in MASTER_DB and dispatches email outside the DB TX. */
  async requestOtp(emailRaw: string): Promise<ApiSuccess<PasswordResetRequestPayload>> {
    const email = emailRaw.trim().toLowerCase();
    const requestId = this.tenantContext.getRequestId();
    const configuredTransport = resolveConfiguredTransport(
      this.emailDelivery.isSmtpConfigured(),
      this.appConfig.isProduction(),
    );

    const dataSource = await this.masterDb.getDataSource();
    const user = await this.readRepo.findActiveUserByEmail(dataSource, email);
    if (!user) {
      return {
        success: true,
        message: AUTH_PASSWORD_RESET_MESSAGES.REQUEST_ACCEPTED,
        data: AuthPasswordResetOtpRecoveryMapper.toRequestPayload(configuredTransport),
        requestId,
      };
    }

    const otpCode = this.crypto.generateOtpCode();
    const emailHash = this.crypto.sha256Hex(email);
    const otpHash = this.crypto.sha256Hex(`${email}:${otpCode}`);
    const expiresAt = new Date(Date.now() + AUTH_PASSWORD_RESET_POLICY.OTP_TTL_MS);

    await this.unitOfWork.execute(dataSource, (session) =>
      this.writeRepo.replaceActiveChallenge(session.manager, {
        userId: user.id,
        emailHash,
        otpHash,
        expiresAt,
      }),
    );

    // Rule 22: external SMTP delivery executes strictly OUTSIDE the database transaction.
    const sendResult = await this.emailDelivery.sendEmail({
      to: email,
      subject: 'Smart Gym 360 - Password Reset Code',
      text: `Your 6-digit password reset code is: ${otpCode}\n\nThis code expires in 10 minutes. If you did not request this, ignore this email.`,
    });
    this.logger.log(
      `Password reset OTP issued requestId=${requestId} delivered=${sendResult.delivered}`,
    );

    return {
      success: true,
      message: AUTH_PASSWORD_RESET_MESSAGES.REQUEST_ACCEPTED,
      data: AuthPasswordResetOtpRecoveryMapper.toRequestPayload(configuredTransport),
      requestId,
    };
  }

  /** Verifies a 6-digit OTP timing-safely with durable attempt lockout and issues a single-use reset token. */
  async verifyOtp(
    emailRaw: string,
    otpCode: string,
  ): Promise<ApiSuccess<PasswordResetVerifyPayload>> {
    const email = emailRaw.trim().toLowerCase();
    const emailHash = this.crypto.sha256Hex(email);
    const candidateHash = this.crypto.sha256Hex(`${email}:${otpCode.trim()}`);
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    const result = await this.unitOfWork.execute(dataSource, async (session) => {
      const challenge = await this.readRepo.findLatestOtpChallengeForUpdate(
        session.manager,
        emailHash,
      );
      if (!challenge || !challenge.otpHash) {
        return { valid: false as const };
      }

      if (
        isChallengeInactive(challenge, Date.now()) ||
        hasExceededOtpAttempts(challenge.attempts)
      ) {
        await this.writeRepo.consumeChallenge(session.manager, challenge.id);
        return { valid: false as const };
      }

      if (!this.crypto.safeEqualHex(challenge.otpHash, candidateHash)) {
        await this.writeRepo.recordFailedOtpAttempt(
          session.manager,
          challenge.id,
          AUTH_PASSWORD_RESET_POLICY.MAX_OTP_ATTEMPTS,
        );
        return { valid: false as const };
      }

      const resetToken = this.crypto.generateResetToken();
      const resetTokenHash = this.crypto.sha256Hex(`${email}:${resetToken}`);
      const grantExpiresAt = new Date(Date.now() + AUTH_PASSWORD_RESET_POLICY.GRANT_TTL_MS);
      const promoted = await this.writeRepo.promoteChallengeToGrant(
        session.manager,
        challenge.id,
        resetTokenHash,
        grantExpiresAt,
      );
      return promoted ? { valid: true as const, resetToken } : { valid: false as const };
    });

    // Throw AFTER TX commit so failed attempt increments and expiry consumption persist durably.
    if (!result.valid) {
      throw new AuthPasswordResetOtpInvalidException();
    }

    return {
      success: true,
      message: AUTH_PASSWORD_RESET_MESSAGES.OTP_VERIFIED,
      data: AuthPasswordResetOtpRecoveryMapper.toVerifyPayload(
        result.resetToken,
        Math.floor(AUTH_PASSWORD_RESET_POLICY.GRANT_TTL_MS / 1000),
      ),
      requestId,
    };
  }

  /** Consumes the grant, updates password, revokes sessions/refresh/push tokens, and records audit + outbox. */
  async confirmReset(
    emailRaw: string,
    resetToken: string,
    newPassword: string,
  ): Promise<ApiSuccess<null>> {
    const email = emailRaw.trim().toLowerCase();
    const emailHash = this.crypto.sha256Hex(email);
    const candidateHash = this.crypto.sha256Hex(`${email}:${resetToken.trim()}`);
    const requestId = this.tenantContext.getRequestId();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const dataSource = await this.masterDb.getDataSource();
    const passwordHash = await this.crypto.hashPassword(newPassword);

    const completed = await this.unitOfWork.execute(dataSource, async (session) => {
      const grant = await this.readRepo.findLatestResetGrantForUpdate(session.manager, emailHash);
      if (!grant || !grant.resetTokenHash) {
        return false;
      }

      if (
        isChallengeInactive(grant, Date.now()) ||
        !this.crypto.safeEqualHex(grant.resetTokenHash, candidateHash)
      ) {
        await this.writeRepo.consumeChallenge(session.manager, grant.id);
        return false;
      }

      return this.writeRepo.completeResetAtomically(session.manager, {
        challengeId: grant.id,
        userId: grant.userId,
        passwordHash,
        correlationId: requestId,
        ipAddress,
      });
    });

    if (!completed) {
      throw new AuthPasswordResetTokenInvalidException();
    }

    return {
      success: true,
      message: AUTH_PASSWORD_RESET_MESSAGES.RESET_COMPLETED,
      data: null,
      requestId,
    };
  }
}
