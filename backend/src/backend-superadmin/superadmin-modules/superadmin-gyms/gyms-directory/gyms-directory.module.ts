// RESPONSIBILITY: Autonomous NestJS sub-module definition for superadmin-gyms/gyms-directory (Rule 0A.2).
// FLOW: SuperadminGymsModule imports GymsDirectoryModule.

import { Module } from '@nestjs/common';

import { SuperadminGymsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-controllers/superadmin-gyms-command.controller';
import { SuperadminGymsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-controllers/superadmin-gyms-query.controller';
import { SuperadminGymsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-read.repository';
import { SuperadminGymsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-write.repository';
import { SuperadminGymsLifecycleService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-lifecycle.service';
import { SuperadminGymsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-orchestrator.service';

/** Autonomous sub-module owning platform_gyms, platform_gym_lifecycle_events, and /superadmin/gyms endpoints. */
@Module({
  controllers: [SuperadminGymsQueryController, SuperadminGymsCommandController],
  providers: [
    SuperadminGymsReadRepository,
    SuperadminGymsWriteRepository,
    SuperadminGymsLifecycleService,
    SuperadminGymsOrchestratorService,
  ],
  exports: [SuperadminGymsOrchestratorService],
})
export class GymsDirectoryModule {}
