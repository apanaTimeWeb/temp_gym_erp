// RESPONSIBILITY: Autonomous NestJS sub-module definition for auth-session/session-status-refresh-and-restore (Rule 0A.2).
// FLOW: AuthSessionModule imports SessionStatusRefreshAndRestoreModule.

import { Module } from '@nestjs/common';

import { AuthSessionCommandController } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-controllers/auth-session-command.controller';
import { AuthSessionQueryController } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-controllers/auth-session-query.controller';
import { AuthSessionReadRepository } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-session-read.repository';
import { AuthSessionWriteRepository } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-repositories/auth-session-write.repository';
import { AuthSessionContextService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-context.service';
import { AuthSessionMfaService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-mfa.service';
import { AuthSessionOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-orchestrator.service';

/** Autonomous sub-module owning /auth/me, /auth/refresh, /auth/switch-context, /auth/mfa/*, /auth/set-cookie(410), and session tables. */
@Module({
  controllers: [AuthSessionQueryController, AuthSessionCommandController],
  providers: [
    AuthSessionReadRepository,
    AuthSessionWriteRepository,
    AuthSessionContextService,
    AuthSessionMfaService,
    AuthSessionOrchestratorService,
  ],
})
export class SessionStatusRefreshAndRestoreModule {}
