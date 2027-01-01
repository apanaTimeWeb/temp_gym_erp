// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-account (Domain Quarantine — zero business logic, Rule 0A.2).
// FLOW: BackendSuperadminModule imports SuperadminAccountModule -> mounts account-profile-overview & account-security.

import { Module } from '@nestjs/common';

import { AccountProfileOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/account-profile-overview.module';
import { AccountSecurityModule } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/account-security.module';

/** Pure aggregator module for superadmin-account (zero unnecessary exports). */
@Module({
  imports: [AccountProfileOverviewModule, AccountSecurityModule],
})
export class SuperadminAccountModule {}
