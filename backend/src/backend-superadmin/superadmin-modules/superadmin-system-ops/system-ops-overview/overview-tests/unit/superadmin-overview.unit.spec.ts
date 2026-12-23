// RESPONSIBILITY: Behavior-level unit tests for system-ops-overview status derivation, service, and RAG formatting (Rules 101, 113, 117).
// FLOW: Jest -> domain helpers, QueryService, RAG mapper.

import {
  SystemOpsBackupStatus,
  SystemOpsHealthStatus,
  SystemOpsMigrationStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-constants/superadmin-overview.enums';
import {
  resolveBackupStatus,
  resolveInfrastructureStatus,
  resolveMigrationStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-domain/superadmin-overview.domain';
import { mapOverviewSummaryToRag } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-mappers/superadmin-overview-rag.mapper';
import { SuperadminOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-services/superadmin-overview-query.service';
import { OVERVIEW_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-tests/fixtures/superadmin-overview-mock-scenarios';
import { createOverviewTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-tests/harness/overview.harness';

describe('SuperadminOverview unit', () => {
  it('derives infrastructure, backup, and migration statuses honestly', () => {
    expect(
      resolveInfrastructureStatus({ dbHealthy: false, redisEnabled: true, redisHealthy: true }),
    ).toBe(SystemOpsHealthStatus.DOWN);
    expect(
      resolveInfrastructureStatus({ dbHealthy: true, redisEnabled: false, redisHealthy: false }),
    ).toBe(SystemOpsHealthStatus.DEGRADED);
    expect(
      resolveInfrastructureStatus({ dbHealthy: true, redisEnabled: true, redisHealthy: true }),
    ).toBe(SystemOpsHealthStatus.HEALTHY);

    const nowMs = Date.parse('2026-12-23T12:00:00.000Z');
    expect(resolveBackupStatus({ lastBackupAtIso: null, failedRecent: 0, nowMs })).toBe(
      SystemOpsBackupStatus.DEGRADED,
    );
    expect(
      resolveBackupStatus({ lastBackupAtIso: '2026-12-20T00:00:00.000Z', failedRecent: 0, nowMs }),
    ).toBe(SystemOpsBackupStatus.DEGRADED);
    expect(
      resolveBackupStatus({ lastBackupAtIso: '2026-12-23T10:00:00.000Z', failedRecent: 1, nowMs }),
    ).toBe(SystemOpsBackupStatus.FAILED);
    expect(
      resolveBackupStatus({ lastBackupAtIso: '2026-12-23T10:00:00.000Z', failedRecent: 0, nowMs }),
    ).toBe(SystemOpsBackupStatus.HEALTHY);

    expect(resolveMigrationStatus([])).toBe(SystemOpsMigrationStatus.UP_TO_DATE);
    expect(resolveMigrationStatus(['SUCCEEDED', 'PENDING'])).toBe(SystemOpsMigrationStatus.PENDING);
    expect(resolveMigrationStatus(['PENDING', 'FAILED'])).toBe(SystemOpsMigrationStatus.FAILED);
    expect(OVERVIEW_MOCK_SCENARIOS.EMPTY.summary.pendingJobs).toBe(0);
  });

  it('aggregates live probes and produces escaped RAG markdown', async () => {
    const moduleRef = await createOverviewTestHarness({
      readRepo: {
        pingMasterDatabase: jest.fn().mockResolvedValue(true),
        countPendingJobs: jest.fn().mockResolvedValue(4),
        getBackupSummary: jest.fn().mockResolvedValue({
          last_backup_at: new Date().toISOString(),
          failed_recent: 0,
        }),
        listLatestMigrationStatuses: jest.fn().mockResolvedValue(['SUCCEEDED']),
      },
    });
    const service = moduleRef.get(SuperadminOverviewQueryService);
    const summary = await service.getSummary();
    expect(summary.infrastructureStatus).toBe(SystemOpsHealthStatus.DEGRADED);
    expect(summary.pendingJobs).toBe(4);
    expect(summary.backupStatus).toBe(SystemOpsBackupStatus.HEALTHY);
    expect(summary.migrationStatus).toBe(SystemOpsMigrationStatus.UP_TO_DATE);

    const md = mapOverviewSummaryToRag(summary);
    expect(md).toContain('# System Operations Summary');
    expect(md).toContain('**Pending Jobs:** 4');
  });
});
