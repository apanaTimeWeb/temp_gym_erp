// RESPONSIBILITY: Autonomous NestJS sub-module definition for auth-login/login-credentials-and-demo-access (Rule 0A.2).
// FLOW: AuthLoginModule imports LoginCredentialsAndDemoAccessModule -> registers login controller & providers.

import { Module } from '@nestjs/common';

import { AuthLoginCommandController } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-controllers/auth-login-command.controller';
import { AuthLoginReadRepository } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-login-read.repository';
import { AuthLoginWriteRepository } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-login-write.repository';
import { AuthLoginCryptoService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-crypto.service';
import { AuthLoginLockoutService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-lockout.service';
import { AuthLoginOrchestratorService } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-services/auth-login-orchestrator.service';

/** Autonomous sub-module owning POST /api/v1/auth/login, MASTER_DB.users, and auth_user_tenant_memberships. */
@Module({
  controllers: [AuthLoginCommandController],
  providers: [
    AuthLoginReadRepository,
    AuthLoginWriteRepository,
    AuthLoginCryptoService,
    AuthLoginLockoutService,
    AuthLoginOrchestratorService,
  ],
  exports: [AuthLoginOrchestratorService],
})
export class LoginCredentialsAndDemoAccessModule {}
