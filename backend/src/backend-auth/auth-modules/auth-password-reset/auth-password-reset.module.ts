// RESPONSIBILITY: Pure Domain Aggregator Module for auth-password-reset (Domain Quarantine — zero business logic, Rule 0A.2).
// FLOW: BackendAuthModule imports AuthPasswordResetModule -> aggregates password-reset-otp-recovery sub-module.

import { Module } from '@nestjs/common';

import { PasswordResetOtpRecoveryModule } from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/password-reset-otp-recovery.module';

/** Pure aggregator module for the auth-password-reset domain container. */
@Module({
  imports: [PasswordResetOtpRecoveryModule],
})
export class AuthPasswordResetModule {}
