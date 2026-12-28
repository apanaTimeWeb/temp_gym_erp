// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-help-support (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerHelpSupportModule -> mounts SupportTicketsModule.

import { Module } from '@nestjs/common';

import { SupportTicketsModule } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [SupportTicketsModule],
})
export class ManagerHelpSupportModule {}
