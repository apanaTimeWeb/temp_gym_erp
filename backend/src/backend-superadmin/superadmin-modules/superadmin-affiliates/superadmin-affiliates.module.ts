// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-affiliates (Domain Quarantine — zero business logic, Rule 0A.2).
// FLOW: BackendSuperadminModule imports SuperadminAffiliatesModule -> mounts AffiliatesPayoutHistoryModule BEFORE AffiliatesManagementModule so static /payout-history registers ahead of /:id.

import { Module } from '@nestjs/common';

import { AffiliatesManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/affiliates-management.module';
import { AffiliatesPayoutHistoryModule } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/affiliates-payout-history.module';

/** Pure aggregator module for superadmin-affiliates (zero unnecessary exports; order prevents route shadowing). */
@Module({
  imports: [AffiliatesPayoutHistoryModule, AffiliatesManagementModule],
})
export class SuperadminAffiliatesModule {}
