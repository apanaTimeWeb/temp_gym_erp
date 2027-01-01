// RESPONSIBILITY: Parameterized MASTER_DB read queries for platform_settings (Rules 17, 53, 75, 113).
// FLOW: QueryService/Orchestrator -> SuperadminSettingsGeneralReadRepository -> PlatformSettingDomainModel.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { SUPERADMIN_SETTINGS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-constants/superadmin-settings-general.constants';
import { SuperadminSettingsGeneralMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-mappers/superadmin-settings-general.mapper';

import type { PlatformSettingDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-domain/superadmin-settings-general.domain';
import type { RawPlatformSettingRow } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-types/superadmin-settings-general.types';
import type { EntityManager } from 'typeorm';

/** Read repository strictly projecting boolean presence for value_encrypted (never returns raw ciphertext). */
@Injectable()
export class SuperadminSettingsGeneralReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Lists all active platform settings ordered deterministically by category then key. */
  async listSettings(): Promise<PlatformSettingDomainModel[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         "id",
         "setting_key",
         "setting_value_json",
         "description",
         "category",
         "data_type",
         "is_sensitive",
         CASE WHEN "value_encrypted" IS NOT NULL AND length("value_encrypted") > 0 THEN 'present' ELSE NULL END AS "value_encrypted",
         "created_at",
         "updated_at"
       FROM "platform_settings"
       WHERE "deleted_at" IS NULL
       ORDER BY "category" ASC, "setting_key" ASC
       LIMIT $1::int`,
      [SUPERADMIN_SETTINGS_LIMITS.MAX_LIST_ROWS],
    );
    return extractReturningRows<RawPlatformSettingRow>(raw).map((row) =>
      SuperadminSettingsGeneralMapper.toDomain(row),
    );
  }

  /** Fetches one active platform setting by UUID (never exposes raw ciphertext). */
  async findActiveById(
    settingId: string,
    manager?: EntityManager,
  ): Promise<PlatformSettingDomainModel | null> {
    const runner = manager ?? (await this.masterDb.getDataSource());
    const raw: unknown = await runner.query(
      `SELECT
         "id",
         "setting_key",
         "setting_value_json",
         "description",
         "category",
         "data_type",
         "is_sensitive",
         CASE WHEN "value_encrypted" IS NOT NULL AND length("value_encrypted") > 0 THEN 'present' ELSE NULL END AS "value_encrypted",
         "created_at",
         "updated_at"
       FROM "platform_settings"
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL
       LIMIT 1`,
      [settingId],
    );
    const first = extractReturningRows<RawPlatformSettingRow>(raw)[0];
    return first ? SuperadminSettingsGeneralMapper.toDomain(first) : null;
  }
}
