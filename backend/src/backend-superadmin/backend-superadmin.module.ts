// RESPONSIBILITY: Root role container module composing SuperadminCoreModule and active superadmin-modules (Rule 2).
// FLOW: AppModule imports BackendSuperadminModule -> mounts Wave 2A domains (gyms, team); 2B-2D plug in here.

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module';
import { SuperadminGymsModule } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/superadmin-gyms.module';
import { SuperadminTeamModule } from '@/backend-superadmin/superadmin-modules/superadmin-team/superadmin-team.module';

/** Role module for backend-superadmin (Wave 2A: gyms + team mounted). */
@Module({
  imports: [SuperadminCoreModule, SuperadminGymsModule, SuperadminTeamModule],
  exports: [SuperadminGymsModule, SuperadminTeamModule],
})
export class BackendSuperadminModule {}
