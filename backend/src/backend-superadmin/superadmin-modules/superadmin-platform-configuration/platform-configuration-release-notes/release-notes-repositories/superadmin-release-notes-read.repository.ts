// RESPONSIBILITY: Parameterized MASTER_DB read queries for release notes and read-only feature-flags projection (Rules 7, 29).
// FLOW: QueryService / Orchestrator -> SuperadminReleaseNotesReadRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { RELEASE_NOTES_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-constants/superadmin-release-notes.constants';
import { SuperadminReleaseNotesMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-mappers/superadmin-release-notes.mapper';

import type { ReleaseNoteDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-domain/superadmin-release-notes.domain';
import type {
  RawFlagProjectionRow,
  RawReleaseNoteRow,
  ReleaseNotesFlagProjectionWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-types/superadmin-release-notes.types';
import type { EntityManager } from 'typeorm';

/** Read repository owning platform_release_notes reads plus read-only platform_feature_flags projection. */
@Injectable()
export class SuperadminReleaseNotesReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Lists active release notes ordered newest first. */
  async listNotes(): Promise<ReleaseNoteDomainModel[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "version", "title", "body", "published_at", "created_at", "updated_at"
       FROM "platform_release_notes"
       WHERE "deleted_at" IS NULL
       ORDER BY COALESCE("published_at", "created_at") DESC, "id" DESC
       LIMIT $1`,
      [RELEASE_NOTES_LIMITS.MAX_NOTES_LIST],
    );
    return extractReturningRows<RawReleaseNoteRow>(raw).map((r) =>
      SuperadminReleaseNotesMapper.toDomain(r),
    );
  }

  /** Fetches one active release note by UUID inside an optional transaction. */
  async findActiveById(
    noteId: string,
    manager?: EntityManager,
  ): Promise<ReleaseNoteDomainModel | null> {
    const exec = manager ?? (await this.masterDb.getDataSource());
    const raw: unknown = await exec.query(
      `SELECT "id", "version", "title", "body", "published_at", "created_at", "updated_at"
       FROM "platform_release_notes"
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL
       LIMIT 1`,
      [noteId],
    );
    const row = extractReturningRows<RawReleaseNoteRow>(raw)[0];
    return row ? SuperadminReleaseNotesMapper.toDomain(row) : null;
  }

  /** Checks whether an active release note already uses the given version tag (optional self-exclude). */
  async existsActiveVersion(version: string, excludeId?: string): Promise<boolean> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = excludeId
      ? await ds.query(
          `SELECT 1 FROM "platform_release_notes"
           WHERE "version" = $1::varchar AND "id" <> $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
          [version, excludeId],
        )
      : await ds.query(
          `SELECT 1 FROM "platform_release_notes"
           WHERE "version" = $1::varchar AND "deleted_at" IS NULL LIMIT 1`,
          [version],
        );
    return extractReturningRows<Record<string, unknown>>(raw).length > 0;
  }

  /** Read-only same-DB projection of platform_feature_flags matching FE combined ListDataSchema (zero writes). */
  async listFlagsProjection(): Promise<ReleaseNotesFlagProjectionWire[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         g."id",
         g."flag_key",
         g."is_enabled",
         g."description",
         g."config_json",
         COALESCE(array_agg(o."gym_id" ORDER BY o."gym_id") FILTER (WHERE o."gym_id" IS NOT NULL), '{}') AS "enabled_tenant_ids"
       FROM "platform_feature_flags" g
       LEFT JOIN "platform_feature_flags" o
         ON o."flag_key" = g."flag_key"
        AND o."gym_id" IS NOT NULL
        AND o."is_enabled" = true
        AND o."deleted_at" IS NULL
       WHERE g."gym_id" IS NULL AND g."deleted_at" IS NULL
       GROUP BY g."id"
       ORDER BY g."created_at" DESC, g."flag_key" ASC
       LIMIT $1`,
      [RELEASE_NOTES_LIMITS.MAX_FLAGS_PROJECTION],
    );
    return extractReturningRows<RawFlagProjectionRow>(raw).map((r) =>
      SuperadminReleaseNotesMapper.toFlagProjectionWire(r),
    );
  }
}
