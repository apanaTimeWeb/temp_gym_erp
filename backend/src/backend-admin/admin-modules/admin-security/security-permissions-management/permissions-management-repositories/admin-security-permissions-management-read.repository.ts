// RESPONSIBILITY: Parameterized TENANT_DB read queries for role overrides and staff overrides (Rules 0G, 7, 39, 70).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TenantDataSourceManagerService -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawRoleOverrideRow,
  RawSingleStaffOverrideRow,
  RawStaffOverrideJoinedRow,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-types/admin-security-permissions-management.types';
import type { EntityManager } from 'typeorm';

/** Read repository enforcing gym_id isolation and statement_timeout reset on pooled connections. */
@Injectable()
export class AdminSecurityPermissionsManagementReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Reads tenant-level role permission overrides scoped strictly by gymId. */
  async findRoleOverridesByGym(gymId: string): Promise<RawRoleOverrideRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows: unknown = await runner.query(
        `SELECT "role_code", "permission_key", "is_allowed"
         FROM "tenant_role_permission_overrides"
         WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL
         ORDER BY "role_code" ASC, "permission_key" ASC`,
        [gymId],
      );
      return extractReturningRows<RawRoleOverrideRow>(rows);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Reads active per-staff overrides via same-DB tenant-matched read join on staff (Rule 39B). */
  async findStaffOverridesByGym(gymId: string): Promise<RawStaffOverrideJoinedRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows: unknown = await runner.query(
        `SELECT
           o."staff_id",
           s."full_name" AS "staff_name",
           s."role_code",
           o."permission_key",
           o."is_allowed"
         FROM "tenant_staff_permission_overrides" o
         INNER JOIN "staff" s
           ON s."id" = o."staff_id"
          AND s."gym_id" = o."gym_id"
          AND s."deleted_at" IS NULL
         WHERE o."gym_id" = $1::uuid AND o."deleted_at" IS NULL
         ORDER BY s."full_name" ASC, o."staff_id" ASC, o."permission_key" ASC`,
        [gymId],
      );
      return extractReturningRows<RawStaffOverrideJoinedRow>(rows);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Reads active permission overrides for one staff member inside an optional transaction manager. */
  async findStaffOverridesByStaffId(
    gymId: string,
    staffId: string,
    manager?: EntityManager,
  ): Promise<RawSingleStaffOverrideRow[]> {
    const sql = `
      SELECT "permission_key", "is_allowed"
      FROM "tenant_staff_permission_overrides"
      WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "deleted_at" IS NULL
      ORDER BY "permission_key" ASC
    `;
    if (manager) {
      const rows: unknown = await manager.query(sql, [gymId, staffId]);
      return extractReturningRows<RawSingleStaffOverrideRow>(rows);
    }
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows: unknown = await runner.query(sql, [gymId, staffId]);
      return extractReturningRows<RawSingleStaffOverrideRow>(rows);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
