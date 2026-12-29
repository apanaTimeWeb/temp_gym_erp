// RESPONSIBILITY: Scoped read-only SQL queries against TENANT_DB.tenant_settings (Rules 0G, 21, 39A, 56, 71).
// FLOW: QueryService -> ReadRepo -> TenantDataSourceManager -> TENANT_DB (parameterized SQL only).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  ALL_BUSINESS_SETTINGS_SECTION_KEYS,
  BUSINESS_SETTINGS_SECTION_KEYS,
} from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';

import type { RawBusinessSettingRow } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-types/manager-business-settings.types';
import type { EntityManager } from 'typeorm';

/** Read-only repository scoped strictly to caller gymId + manager-namespaced keys. */
@Injectable()
export class ManagerBusinessSettingsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(
    work: (query: (sql: string, params?: unknown[]) => Promise<unknown>) => Promise<T>,
  ): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work((sql, params) => runner.query(sql, params));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches all active manager settings section rows inside caller gym. */
  async findAllSections(
    gymId: string,
    txManager?: EntityManager,
  ): Promise<RawBusinessSettingRow[]> {
    const sql = `SELECT ts."setting_key", ts."setting_value_json", ts."business_timezone", ts."updated_at"
       FROM "tenant_settings" ts
       WHERE ts."gym_id" = $1::uuid
         AND ts."setting_key" = ANY($2::text[])
         AND ts."deleted_at" IS NULL
       ORDER BY ts."setting_key" ASC`;
    const params = [gymId, [...ALL_BUSINESS_SETTINGS_SECTION_KEYS]];
    const rows = txManager
      ? await txManager.query(sql, params)
      : await this.withRunner((query) => query(sql, params));
    return rows as RawBusinessSettingRow[];
  }

  /** Resolves authoritative gym business_timezone preferring manager_preferences, then latest active row. */
  async findGymTimezone(
    gymId: string,
    txManager?: EntityManager,
  ): Promise<string | null> {
    const sql = `SELECT ts."business_timezone"
       FROM "tenant_settings" ts
       WHERE ts."gym_id" = $1::uuid
         AND ts."deleted_at" IS NULL
         AND NULLIF(BTRIM(ts."business_timezone"), '') IS NOT NULL
       ORDER BY (CASE WHEN ts."setting_key" = $2::varchar THEN 0 ELSE 1 END) ASC,
                ts."updated_at" DESC
       LIMIT 1`;
    const params = [gymId, BUSINESS_SETTINGS_SECTION_KEYS.PREFERENCES];
    const rows = txManager
      ? await txManager.query(sql, params)
      : await this.withRunner((query) => query(sql, params));
    const first = Array.isArray(rows)
      ? (rows[0] as { business_timezone?: unknown } | undefined)
      : undefined;
    return typeof first?.business_timezone === 'string' && first.business_timezone.trim().length > 0
      ? first.business_timezone.trim()
      : null;
  }
}
