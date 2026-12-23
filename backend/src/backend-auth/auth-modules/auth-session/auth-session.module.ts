// RESPONSIBILITY: Pure Domain Aggregator Module for auth-session (Domain Quarantine — zero business logic, Rule 0A.2).
// FLOW: BackendAuthModule imports AuthSessionModule -> aggregates session status & ghost restoration sub-modules.

import { Module } from '@nestjs/common';

import { SessionGhostRestorationModule } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/session-ghost-restoration.module';
import { SessionStatusRefreshAndRestoreModule } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/session-status-refresh-and-restore.module';

/** Pure aggregator module for the auth-session domain container. */
@Module({
  imports: [SessionStatusRefreshAndRestoreModule, SessionGhostRestorationModule],
  exports: [SessionStatusRefreshAndRestoreModule, SessionGhostRestorationModule],
})
export class AuthSessionModule {}
