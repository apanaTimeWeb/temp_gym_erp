// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-gyms (Domain Quarantine — Rule 0A.2).
// FLOW: BackendSuperadminModule imports SuperadminGymsModule -> aggregates directory + detail sub-modules.

import { Module } from '@nestjs/common';

import { GymsDetailModule } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/gyms-detail.module';
import { GymsDirectoryModule } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/gyms-directory.module';

/** Pure aggregator module for superadmin-gyms domain. */
@Module({
  imports: [GymsDirectoryModule, GymsDetailModule],
  exports: [GymsDirectoryModule, GymsDetailModule],
})
export class SuperadminGymsModule {}
