// RESPONSIBILITY: Autonomous Tier 4 feature module wiring library-diet-plans controllers, services & repos (Rules 0E, 0H, 0I).
import { Module } from '@nestjs/common';

import { ManagerLibraryDietPlansCommandController } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-controllers/manager-library-diet-plans-command.controller';
import { ManagerLibraryDietPlansQueryController } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-controllers/manager-library-diet-plans-query.controller';
import { ManagerLibraryDietPlansReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/manager-library-diet-plans-read.repository';
import { ManagerLibraryDietPlansWriteRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/manager-library-diet-plans-write.repository';
import { ManagerLibraryDietPlansOrchestratorService } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-services/manager-library-diet-plans-orchestrator.service';
import { ManagerLibraryDietPlansQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-services/manager-library-diet-plans-query.service';

@Module({
  controllers: [ManagerLibraryDietPlansQueryController, ManagerLibraryDietPlansCommandController],
  providers: [
    ManagerLibraryDietPlansReadRepository,
    ManagerLibraryDietPlansWriteRepository,
    ManagerLibraryDietPlansQueryService,
    ManagerLibraryDietPlansOrchestratorService,
  ],
})
export class LibraryDietPlansModule {}
