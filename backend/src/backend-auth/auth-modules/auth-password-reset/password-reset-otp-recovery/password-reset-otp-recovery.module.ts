// RESPONSIBILITY: Autonomous NestJS sub-module for auth-password-reset/password-reset-otp-recovery (Rules 0A.2, 0E).
// FLOW: AuthPasswordResetModule imports PasswordResetOtpRecoveryModule (zero sibling imports).

import { Module } from '@nestjs/common';

import { AuthPasswordResetCommandController } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-controllers/auth-password-reset-command.controller';
import { AuthPasswordResetReadRepository } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-repositories/auth-password-reset-read.repository';
import { AuthPasswordResetWriteRepository } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-repositories/auth-password-reset-write.repository';
import { AuthPasswordResetCryptoService } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-services/auth-password-reset-crypto.service';
import { AuthPasswordResetOrchestratorService } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-services/auth-password-reset-orchestrator.service';

/** Autonomous sub-module owning durable 3-step OTP password recovery. */
@Module({
  controllers: [AuthPasswordResetCommandController],
  providers: [
    AuthPasswordResetCryptoService,
    AuthPasswordResetReadRepository,
    AuthPasswordResetWriteRepository,
    AuthPasswordResetOrchestratorService,
  ],
})
export class PasswordResetOtpRecoveryModule {}
