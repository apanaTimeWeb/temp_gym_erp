// RESPONSIBILITY: Pure Domain Aggregator Module for superadmin-team (Domain Quarantine — Rule 0A.2).
// FLOW: BackendSuperadminModule imports SuperadminTeamModule -> aggregates team-management sub-module.

import { Module } from '@nestjs/common';

import { TeamManagementModule } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/team-management.module';

/** Pure aggregator module for superadmin-team domain. */
@Module({
  imports: [TeamManagementModule],
  exports: [TeamManagementModule],
})
export class SuperadminTeamModule {}
