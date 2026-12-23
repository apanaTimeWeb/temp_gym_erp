// RESPONSIBILITY: Autonomous NestJS module for system-ops-migrations (Rules 0A.1, 0I, 75).
// FLOW: SuperadminSystemOpsModule -> imports leaf module (zero exports; owns platform_tenant_migration_runs).

import { Module } from '@nestjs/common';

import { SuperadminMigrationsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-controllers/superadmin-migrations-command.controller';
import { SuperadminMigrationsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-controllers/superadmin-migrations-query.controller';
import { SuperadminMigrationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/superadmin-migrations-read.repository';
import { SuperadminMigrationsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/superadmin-migrations-write.repository';
import { SuperadminMigrationsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-services/superadmin-migrations-orchestrator.service';
import { SuperadminMigrationsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-services/superadmin-migrations-query.service';

/** Autonomous tenant schema migrations submodule (strictly zero exports). */
@Module({
  controllers: [SuperadminMigrationsQueryController, SuperadminMigrationsCommandController],
  providers: [
    SuperadminMigrationsReadRepository,
    SuperadminMigrationsWriteRepository,
    SuperadminMigrationsQueryService,
    SuperadminMigrationsOrchestratorService,
  ],
})
export class SystemOpsMigrationsModule {}
