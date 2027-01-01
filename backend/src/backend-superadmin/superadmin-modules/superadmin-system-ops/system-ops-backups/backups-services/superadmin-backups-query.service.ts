// RESPONSIBILITY: Read service serving backup lists, schedule, health posture, and S3 signed download URLs (Rules 75, 94, 113, 122).
// FLOW: QueryController -> SuperadminBackupsQueryService -> ReadRepository / S3StorageService -> Wire payloads.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { S3StorageService } from '@/infrastructure/storage/s3-storage.service';

import { BACKUPS_DEFAULTS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.constants';
import { PlatformBackupStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';
import {
  SuperadminBackupArtifactUnavailableException,
  SuperadminBackupNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-exceptions/superadmin-backups.exceptions';
import { SuperadminBackupsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-mappers/superadmin-backups.mapper';
import { SuperadminBackupsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/superadmin-backups-read.repository';

import type { SuperadminBackupsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-dto/superadmin-backups.dto';
import type {
  BackupDownloadWire,
  BackupHealthWire,
  BackupRecordWire,
  BackupScheduleWire,
  BackupsPaginationMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-types/superadmin-backups.types';

/** CQRS read service keeping S3 pre-signing strictly gated on completed, uploaded artifacts. */
@Injectable()
export class SuperadminBackupsQueryService {
  constructor(
    private readonly readRepo: SuperadminBackupsReadRepository,
    private readonly storage: S3StorageService,
  ) {}

  /** Returns paginated backup snapshot rows plus FE-compatible PaginationMeta (`totalPages >= 1`). */
  async listBackups(
    query: SuperadminBackupsListQueryDto,
  ): Promise<{ items: BackupRecordWire[]; meta: BackupsPaginationMeta }> {
    const page = query.page ?? 1;
    const limit = Math.min(
      query.limit ?? BACKUPS_DEFAULTS.DEFAULT_PAGE_SIZE,
      BACKUPS_DEFAULTS.MAX_PAGE_SIZE,
    );
    const { items, total } = await this.readRepo.listBackups({
      page,
      limit,
      search: query.search,
      status: query.status,
    });
    const baseMeta = buildPaginationMeta(total, page, limit);
    const totalPages = Math.max(1, baseMeta.totalPages);
    return {
      items: items.map((row) => SuperadminBackupsMapper.toBackupWire(row)),
      meta: {
        ...baseMeta,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  /** Returns persisted global automated backup schedule or documented default values. */
  async getSchedule(): Promise<BackupScheduleWire> {
    const row = await this.readRepo.findGlobalSchedule();
    return SuperadminBackupsMapper.toScheduleWire(row);
  }

  /** Returns live per-gym backup posture and recorded restore history runs. */
  async getHealth(): Promise<BackupHealthWire> {
    const [tenants, restoreRuns] = await Promise.all([
      this.readRepo.listTenantBackupHealth(),
      this.readRepo.listRecentRestoreRuns(),
    ]);
    return SuperadminBackupsMapper.toHealthWire(tenants, restoreRuns);
  }

  /** Issues a short-lived private S3 download URL when uploaded, else honest 404 (never dummy URLs). */
  async getDownloadUrl(backupId: string): Promise<BackupDownloadWire> {
    const row = await this.readRepo.findActiveById(backupId);
    if (!row) throw new SuperadminBackupNotFoundException(backupId);
    if (
      row.status !== PlatformBackupStatus.COMPLETED ||
      !row.storage_ready ||
      !row.object_key ||
      row.object_key.startsWith('backups/pending/')
    ) {
      throw new SuperadminBackupArtifactUnavailableException();
    }
    const downloadUrl = await this.storage.createPresignedDownloadUrl(row.object_key);
    return { downloadUrl };
  }
}
