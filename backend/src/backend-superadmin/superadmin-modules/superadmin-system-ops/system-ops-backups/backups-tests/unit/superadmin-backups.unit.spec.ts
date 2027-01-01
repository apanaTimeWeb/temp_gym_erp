// RESPONSIBILITY: Behavioral unit tests covering domain helpers, download gating, restore 409, and RAG secret redaction (Rules 101, 117).
// FLOW: Jest -> pure helpers + createBackupsTestHarness().

import {
  BackupHealthStatus,
  BackupWireStatus,
  PlatformBackupStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';
import {
  bytesToMegabytes,
  computeBackupHealthStatus,
  escapeBackupLikePattern,
  formatBackupSizeLabel,
  isValidBackupCronExpression,
  mapDbBackupStatusToWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-domain/superadmin-backups.domain';
import {
  SuperadminBackupArtifactUnavailableException,
  SuperadminBackupInvalidCronException,
  SuperadminBackupRestoreNotReadyException,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-exceptions/superadmin-backups.exceptions';
import {
  mapBackupDownloadToRag,
  mapBackupsListToRag,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-mappers/superadmin-backups-rag.mapper';
import { SuperadminBackupsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-services/superadmin-backups-orchestrator.service';
import { SuperadminBackupsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-services/superadmin-backups-query.service';
import { createBackupsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-tests/harness/backups.harness';
import { BACKUPS_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-tests/harness/backups.seed';

describe('SuperadminBackups unit behavior', () => {
  it('validates 5-field numeric cron expressions matching FE subset', () => {
    expect(isValidBackupCronExpression('0 2 * * *')).toBe(true);
    expect(isValidBackupCronExpression('*/15 0-6 1,15 * 1-5')).toBe(true);
    expect(isValidBackupCronExpression('0 2 * *')).toBe(false);
    expect(isValidBackupCronExpression('61 2 * * *')).toBe(false);
    expect(isValidBackupCronExpression('@daily')).toBe(false);
  });

  it('maps DB statuses, escapes LIKE wildcards, formats BIGINT sizes, and computes health bands', () => {
    expect(mapDbBackupStatusToWire(PlatformBackupStatus.COMPLETED)).toBe(BackupWireStatus.SUCCESS);
    expect(mapDbBackupStatusToWire(PlatformBackupStatus.PENDING)).toBe(
      BackupWireStatus.IN_PROGRESS,
    );
    expect(mapDbBackupStatusToWire(PlatformBackupStatus.FAILED)).toBe(BackupWireStatus.FAILED);
    expect(escapeBackupLikePattern('100%_a\\b')).toBe('100\\%\\_a\\\\b');
    expect(bytesToMegabytes(String(256 * 1024 * 1024))).toBe(256);
    expect(formatBackupSizeLabel(String(2 * 1024 * 1024 * 1024))).toBe('2 GB');
    expect(computeBackupHealthStatus(PlatformBackupStatus.COMPLETED, 4, true)).toBe(
      BackupHealthStatus.HEALTHY,
    );
    expect(computeBackupHealthStatus(PlatformBackupStatus.COMPLETED, 30, true)).toBe(
      BackupHealthStatus.WARNING,
    );
    expect(computeBackupHealthStatus(PlatformBackupStatus.COMPLETED, 52, true)).toBe(
      BackupHealthStatus.FAILED,
    );
    expect(computeBackupHealthStatus(null, 0, false)).toBe(BackupHealthStatus.FAILED);
  });

  it('gates download URLs strictly on completed storage-ready artifacts and redacts RAG tokens', async () => {
    const findActiveById = jest
      .fn()
      .mockResolvedValueOnce({
        id: BACKUPS_SEED_IDS.BACKUP_NO_OBJ_ID,
        gym_id: BACKUPS_SEED_IDS.GYM_STALE_ID,
        gym_name: 'Prime',
        db_name: 'db_prime',
        database_name: 'db_prime',
        object_key: 'backups/pending/x.dump',
        storage_ready: false,
        status: PlatformBackupStatus.COMPLETED,
        size_bytes: '1024',
        completed_at: new Date(),
        created_at: new Date(),
      })
      .mockResolvedValueOnce({
        id: BACKUPS_SEED_IDS.BACKUP_READY_ID,
        gym_id: BACKUPS_SEED_IDS.GYM_HEALTHY_ID,
        gym_name: 'Iron Core',
        db_name: 'db_iron',
        database_name: 'db_iron',
        object_key: 'backups/verified/iron-core.dump',
        storage_ready: true,
        status: PlatformBackupStatus.COMPLETED,
        size_bytes: String(256 * 1024 * 1024),
        completed_at: new Date(),
        created_at: new Date(),
      });
    const storageMock = {
      createPresignedDownloadUrl: jest.fn(
        async () => 'https://s3.example.test/backups/iron.dump?X-Amz-Signature=secret',
      ),
    };
    const moduleRef = await createBackupsTestHarness({
      readRepo: { findActiveById },
      writeRepo: {},
      storage: storageMock,
    });
    const queryService = moduleRef.get(SuperadminBackupsQueryService);

    await expect(queryService.getDownloadUrl(BACKUPS_SEED_IDS.BACKUP_NO_OBJ_ID)).rejects.toThrow(
      SuperadminBackupArtifactUnavailableException,
    );
    expect(storageMock.createPresignedDownloadUrl).not.toHaveBeenCalled();

    const issued = await queryService.getDownloadUrl(BACKUPS_SEED_IDS.BACKUP_READY_ID);
    expect(issued.downloadUrl).toContain('https://s3.example.test/');
    expect(mapBackupDownloadToRag()).not.toContain('X-Amz-Signature');
    expect(
      mapBackupsListToRag([
        {
          id: 'id-1',
          tenantName: 'Iron | Core\nGym',
          databaseName: 'db_iron',
          sizeMB: 256,
          status: BackupWireStatus.SUCCESS,
          timestamp: '2026-12-23T02:00:00Z',
        },
      ]),
    ).toContain('Iron \\| Core Gym');
  });

  it('rejects invalid cron and non-completed snapshots on restore', async () => {
    const moduleRef = await createBackupsTestHarness({
      readRepo: {},
      writeRepo: {
        lockActiveBackupById: jest.fn().mockResolvedValue({
          id: BACKUPS_SEED_IDS.BACKUP_FAILED_ID,
          gym_id: BACKUPS_SEED_IDS.GYM_FAILED_ID,
          gym_name: 'Old Town',
          db_name: 'db_old',
          database_name: 'db_old',
          object_key: 'backups/pending/old.dump',
          storage_ready: false,
          status: PlatformBackupStatus.FAILED,
          size_bytes: '0',
          completed_at: null,
          created_at: new Date(),
        }),
      },
    });
    const orchestrator = moduleRef.get(SuperadminBackupsOrchestratorService);

    await expect(
      orchestrator.updateSchedule({ cronExpression: 'bad cron!', retentionDays: 30 }, 'key-1'),
    ).rejects.toThrow(SuperadminBackupInvalidCronException);
    await expect(
      orchestrator.restoreBackup(BACKUPS_SEED_IDS.BACKUP_FAILED_ID, 'key-2', 'RESTORE'),
    ).rejects.toThrow(SuperadminBackupRestoreNotReadyException);
  });
});
