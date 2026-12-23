// RESPONSIBILITY: Autonomous NestJS sub-module definition for auth-session/session-ghost-restoration (Rule 0A.2).
// FLOW: AuthSessionModule imports SessionGhostRestorationModule.

import { Module } from '@nestjs/common';

import { AuthGhostCommandController } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-controllers/auth-ghost-command.controller';
import { AuthGhostOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-services/auth-ghost-orchestrator.service';

/** Autonomous sub-module owning the documented stub exit-ghost-login endpoint (Rule 81). */
@Module({
  controllers: [AuthGhostCommandController],
  providers: [AuthGhostOrchestratorService],
  exports: [AuthGhostOrchestratorService],
})
export class SessionGhostRestorationModule {}
