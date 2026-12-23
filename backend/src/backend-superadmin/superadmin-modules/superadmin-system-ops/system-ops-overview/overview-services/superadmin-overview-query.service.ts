// RESPONSIBILITY: Read service composing live System Ops summary cards without fake data or sibling calls (Rules 75, 113).
// FLOW: QueryController -> SuperadminOverviewQueryService -> ReadRepository + RedisClientService -> Mapper.

import { Injectable } from '@nestjs/common';

import { RedisClientService } from '@/infrastructure/redis/redis-client.service';

import {
  resolveBackupStatus,
  resolveInfrastructureStatus,
  resolveMigrationStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-domain/superadmin-overview.domain';
import {
  SuperadminOverviewMapper,
  toNullableIso,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-mappers/superadmin-overview.mapper';
import { SuperadminOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-repositories/superadmin-overview-read.repository';

import type { SystemOpsSummaryWire } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-types/superadmin-overview.types';

/** CQRS read service aggregating live DB, Redis, backup, job, and migration health. */
@Injectable()
export class SuperadminOverviewQueryService {
  constructor(
    private readonly readRepo: SuperadminOverviewReadRepository,
    private readonly redisClient: RedisClientService,
  ) {}

  /** Computes frozen SuperadminSystemOpsSummarySchema directly from live runtime and MASTER_DB probes. */
  async getSummary(): Promise<SystemOpsSummaryWire> {
    const [dbHealthy, redisHealth, pendingJobs, backupRow, migrationStatuses] = await Promise.all([
      this.readRepo.pingMasterDatabase(),
      this.redisClient.checkHealth(),
      this.readRepo.countPendingJobs(),
      this.readRepo.getBackupSummary(),
      this.readRepo.listLatestMigrationStatuses(),
    ]);

    const lastBackupAtIso = toNullableIso(backupRow.last_backup_at);
    return SuperadminOverviewMapper.toSummaryWire({
      infrastructureStatus: resolveInfrastructureStatus({
        dbHealthy,
        redisEnabled: this.redisClient.isEnabled(),
        redisHealthy: redisHealth.healthy,
      }),
      pendingJobs,
      lastBackupAt: lastBackupAtIso,
      backupStatus: resolveBackupStatus({
        lastBackupAtIso,
        failedRecent: backupRow.failed_recent,
      }),
      migrationStatus: resolveMigrationStatus(migrationStatuses),
    });
  }
}
