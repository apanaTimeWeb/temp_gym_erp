// RESPONSIBILITY: Pure Domain Aggregator Module for auth-login (Domain Quarantine — zero business logic, Rule 0A.2).
// FLOW: BackendAuthModule imports AuthLoginModule -> aggregates login sub-module.

import { Module } from '@nestjs/common';

import { LoginCredentialsAndDemoAccessModule } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/login-credentials-and-demo-access.module';

/** Pure aggregator module for the auth-login domain container. */
@Module({
  imports: [LoginCredentialsAndDemoAccessModule],
  exports: [LoginCredentialsAndDemoAccessModule],
})
export class AuthLoginModule {}
