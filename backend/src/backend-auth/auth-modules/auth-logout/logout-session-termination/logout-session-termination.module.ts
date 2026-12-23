// RESPONSIBILITY: Autonomous NestJS sub-module definition for auth-logout/logout-session-termination (Rule 0A.2).
// FLOW: AuthLogoutModule imports LogoutSessionTerminationModule.

import { Module } from '@nestjs/common';

import { AuthLogoutCommandController } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-controllers/auth-logout-command.controller';
import { AuthLogoutWriteRepository } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-repositories/auth-logout-write.repository';
import { AuthLogoutOrchestratorService } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-services/auth-logout-orchestrator.service';

/** Autonomous sub-module owning POST /api/v1/auth/logout session revocation. */
@Module({
  controllers: [AuthLogoutCommandController],
  providers: [AuthLogoutWriteRepository, AuthLogoutOrchestratorService],
  exports: [AuthLogoutOrchestratorService],
})
export class LogoutSessionTerminationModule {}
