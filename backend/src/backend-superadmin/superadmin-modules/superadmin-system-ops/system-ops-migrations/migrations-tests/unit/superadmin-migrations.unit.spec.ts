// RESPONSIBILITY: Behavior-level unit tests for system-ops-migrations mapping, validation, guards, and RAG escaping (Rules 52, 101, 117).
// FLOW: Jest -> domain helpers, mapper, QueryService, OrchestratorService.

import {
  MigrationFilterStatus,
  MigrationWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.enums';
import {
  buildMigrationDescription,
  mapFilterStatusToDb,
  mapRunStatusToWire,
  sanitizeMigrationErrorSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-domain/superadmin-migrations.domain';
import {
  SuperadminMigrationAlreadyQueuedException,
  SuperadminMigrationNoActiveTenantsException,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-exceptions/superadmin-migrations.exceptions';
import { mapMigrationsListToRag } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-mappers/superadmin-migrations-rag.mapper';
import { SuperadminMigrationsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-mappers/superadmin-migrations.mapper';
import { TenantMigrationRunStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/platform-tenant-migration-run.entity';
import { SuperadminMigrationsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-services/superadmin-migrations-orchestrator.service';
import { SuperadminMigrationsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-services/superadmin-migrations-query.service';
import { MIGRATIONS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-tests/fixtures/superadmin-migrations-mock-scenarios';
import { createMigrationsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-tests/harness/migrations.harness';
import { MIGRATIONS_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-tests/harness/migrations.seed';

import type { RawMigrationRunRow } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-types/superadmin-migrations.types';

const SAMPLE_ROW: RawMigrationRunRow = {
  id: MIGRATIONS_SEED_IDS.RUN_FAILED_ID,
  gym_id: MIGRATIONS_SEED_IDS.GYM_TWO_ID,
  gym_name: 'Pulse|Hub\nStudio',
  from_version: 'v1.4.0',
  to_version: 'v1.5.0',
  status: TenantMigrationRunStatus.FAILED,
  error_summary: 'Lock timeout\npassword=raw_secret',
  created_at: '2026-12-23T10:00:00.000Z',
  finished_at: '2026-12-23T10:00:05.000Z',
};

describe('SuperadminMigrations unit', () => {
  it('maps statuses, filters, descriptions, durations, and sanitized error summaries', () => {
    expect(mapRunStatusToWire(TenantMigrationRunStatus.PENDING)).toBe(MigrationWireStatus.PENDING);
    expect(mapRunStatusToWire(TenantMigrationRunStatus.RUNNING)).toBe(
      MigrationWireStatus.IN_PROGRESS,
    );
    expect(mapRunStatusToWire(TenantMigrationRunStatus.SUCCEEDED)).toBe(
      MigrationWireStatus.COMPLETED,
    );
    expect(mapRunStatusToWire(TenantMigrationRunStatus.FAILED)).toBe(MigrationWireStatus.FAILED);
    expect(mapFilterStatusToDb(MigrationFilterStatus.ROLLED_BACK)).toBe('NONE');
    expect(mapFilterStatusToDb(MigrationFilterStatus.SUCCESS)).toBe(
      TenantMigrationRunStatus.SUCCEEDED,
    );
    expect(buildMigrationDescription(null, 'v1.6.0')).toBe('Schema rollout to v1.6.0');
    expect(sanitizeMigrationErrorSummary('First line\nsecret=123')).toBe('First line');

    const wire = SuperadminMigrationsMapper.toLogWire(SAMPLE_ROW);
    expect(wire.durationMs).toBe(5000);
    expect(wire.errorLog).toBe('Lock timeout');
    expect(MIGRATIONS_MOCK_SCENARIOS.EMPTY.runs).toHaveLength(0);

    const md = mapMigrationsListToRag([wire]);
    expect(md).toContain('Pulse\\|Hub Studio');
    expect(md).not.toContain('raw_secret');
    expect(md).not.toContain('Lock timeout');
  });

  it('enforces PaginationMeta >= 1 totalPages and refuses rollout with 0 active tenants or duplicate queued version', async () => {
    const listRuns = jest.fn().mockResolvedValue({ items: [], total: 0 });
    const listActiveRolloutTargets = jest
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { gym_id: MIGRATIONS_SEED_IDS.GYM_ONE_ID, latest_version: 'v1.5.0' },
      ]);
    const findInFlightGymIdsForVersion = jest
      .fn()
      .mockResolvedValue(new Set([MIGRATIONS_SEED_IDS.GYM_ONE_ID]));

    const moduleRef = await createMigrationsTestHarness({
      readRepo: { listRuns, listActiveRolloutTargets },
      writeRepo: { findInFlightGymIdsForVersion },
    });

    const queryService = moduleRef.get(SuperadminMigrationsQueryService);
    const listRes = await queryService.listRuns({ page: 1, limit: 20, format: 'json' });
    expect(listRes.data).toEqual([]);
    expect(listRes.meta.totalPages).toBe(1);

    const orch = moduleRef.get(SuperadminMigrationsOrchestratorService);
    const k = '550e8400-e29b-41d4-a716-446655443110';
    await expect(orch.triggerRollout({ targetVersion: 'v1.6.0' }, k)).rejects.toThrow(
      SuperadminMigrationNoActiveTenantsException,
    );
    await expect(orch.triggerRollout({ targetVersion: 'v1.5.1' }, k)).rejects.toThrow(
      SuperadminMigrationAlreadyQueuedException,
    );
  });
});
