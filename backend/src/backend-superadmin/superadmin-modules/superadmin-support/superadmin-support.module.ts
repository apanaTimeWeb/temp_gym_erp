// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-support (Rule 0A.2).
// FLOW: BackendSuperadminModule -> SuperadminSupportModule -> SupportTicketsManagementModule (zero exports).

import { Module } from '@nestjs/common';

import { SupportTicketsManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/support-tickets-management.module';

/** Pure aggregator module mounting verified superadmin-support submodules (1/1 active). */
@Module({
  imports: [SupportTicketsManagementModule],
})
export class SuperadminSupportModule {}
