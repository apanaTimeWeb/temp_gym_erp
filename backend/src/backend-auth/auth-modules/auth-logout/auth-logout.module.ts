// RESPONSIBILITY: Pure Domain Aggregator Module for auth-logout (Domain Quarantine — zero business logic, Rule 0A.2).
// FLOW: BackendAuthModule imports AuthLogoutModule -> aggregates logout session termination sub-module.

import { Module } from '@nestjs/common';

import { LogoutSessionTerminationModule } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/logout-session-termination.module';

/** Pure aggregator module for the auth-logout domain container. */
@Module({
  imports: [LogoutSessionTerminationModule],
  exports: [LogoutSessionTerminationModule],
})
export class AuthLogoutModule {}
