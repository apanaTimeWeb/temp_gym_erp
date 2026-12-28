// RESPONSIBILITY: Scoped read-only SQL queries against TENANT_DB.tenant_settings (Rules 0G, 21, 39A, 56, 71).
// FLOW: QueryService -> ReadRepo -> TenantDataSourceManager -> TENANT_DB (parameterized SQL only).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { ALL_BUSINESS_SETTINGS_SECTION_KEYS } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';

import type { RawBusinessSettingRow } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';
import type { EntityManager } from 'typeorm';

/** Read-only repository scoped strictly to caller gymId + manager-namespaced keys. */
@Injectable()
export class ManagerBusinessSettingsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Fetches all active manager settings section rows inside caller gym. */
  async findAllSections(
    gymId: string,
    txManager?: EntityManager,
  ): Promise<RawBusinessSettingRow[]> {
    const manager = txManager ?? (await this.tenantDbManager.getCurrentTenantDataSource()).manager;
    const rows: unknown = await manager.query(
      `SELECT ts."setting_key", ts."setting_value_json", ts."business_timezone", ts."updated_at"
       FROM "tenant_settings" ts
       WHERE ts."gym_id" = $1::uuid
         AND ts."setting_key" = ANY($2::text[])
         AND ts."deleted_at" IS NULL
       ORDER BY ts."setting_key" ASC`,
      [gymId, [...ALL_BUSINESS_SETTINGS_SECTION_KEYS]],
    );
    return rows as RawBusinessSettingRow[];
  }
}
