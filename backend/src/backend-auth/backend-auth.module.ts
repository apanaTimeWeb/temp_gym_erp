// RESPONSIBILITY: Root role container module composing AuthCoreModule and auth-modules (Rule 2).
// FLOW: AppModule imports BackendAuthModule -> mounts login, session, logout, and ghost-exit endpoints.

import { Module } from '@nestjs/common';

import { AuthCoreModule } from '@/backend-auth/auth-core/auth-core.module';
import { AuthLoginModule } from '@/backend-auth/auth-modules/auth-login/auth-login.module';
import { AuthLogoutModule } from '@/backend-auth/auth-modules/auth-logout/auth-logout.module';
import { AuthSessionModule } from '@/backend-auth/auth-modules/auth-session/auth-session.module';

/** Role module for backend-auth (auth-password-reset remains reserved until frontend contract exists). */
@Module({
  imports: [AuthCoreModule, AuthLoginModule, AuthSessionModule, AuthLogoutModule],
  exports: [AuthLoginModule, AuthSessionModule, AuthLogoutModule],
})
export class BackendAuthModule {}
