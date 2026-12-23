// RESPONSIBILITY: Autonomous NestJS module for system-ops-backups (Rules 0A.1, 0I, 75).
// FLOW: SuperadminSystemOpsModule -> imports leaf module (zero exports, forFeature only).

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SuperadminBackupsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-controllers/superadmin-backups-command.controller';
import { SuperadminBackupsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-controllers/superadmin-backups-query.controller';
import { PlatformBackupRestoreRunEntity } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/platform-backup-restore-run.entity';
import { PlatformBackupScheduleEntity } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/platform-backup-schedule.entity';
import { PlatformBackupEntity } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/platform-backup.entity';
import { SuperadminBackupsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/superadmin-backups-read.repository';
import { SuperadminBackupsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/superadmin-backups-write.repository';
import { SuperadminBackupsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-services/superadmin-backups-orchestrator.service';
import { SuperadminBackupsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-services/superadmin-backups-query.service';

/** Autonomous platform backups submodule (strictly zero exports). */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      PlatformBackupScheduleEntity,
      PlatformBackupEntity,
      PlatformBackupRestoreRunEntity,
    ]),
  ],
  controllers: [SuperadminBackupsQueryController, SuperadminBackupsCommandController],
  providers: [
    SuperadminBackupsReadRepository,
    SuperadminBackupsWriteRepository,
    SuperadminBackupsQueryService,
    SuperadminBackupsOrchestratorService,
  ],
})
export class SystemOpsBackupsModule {}
