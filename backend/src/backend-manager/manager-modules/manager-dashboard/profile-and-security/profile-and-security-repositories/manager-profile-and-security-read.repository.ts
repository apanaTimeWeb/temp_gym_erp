// RESPONSIBILITY: Parameterized read queries separating MASTER_DB identity reads from TENANT_DB branch lookup (Rules 7, 35, 39A, 39B).
// FLOW: QueryService / Orchestrator -> ReadRepository -> MASTER_DB (users + memberships) / TENANT_DB (branches).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { UserRole } from '@/core/constants/auth.roles.constants';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  RawManagerBranchRow,
  RawManagerCredentialRow,
  RawManagerProfileRow,
} from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-types/manager-profile-and-security.types';
import type { DataSource } from 'typeorm';

/** Read-only repository enforcing strict MASTER_DB vs TENANT_DB separation with zero cross-DB joins. */
@Injectable()
export class ManagerProfileAndSecurityReadRepository {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly tenantDbManager: TenantDataSourceManagerService,
  ) {}

  private async withRunner<T>(
    ds: DataSource,
    work: (query: (sql: string, params?: unknown[]) => Promise<unknown>) => Promise<T>,
  ): Promise<T> {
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

  /** Fetches sanitized profile row strictly for active MANAGER membership in the verified gym/branch. */
  async findProfileByUserAndScope(
    userId: string,
    gymId: string,
    branchId: string,
  ): Promise<RawManagerProfileRow | null> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await this.withRunner(ds, (query) =>
      query(
        `SELECT u."id", u."full_name", u."email", u."phone", m."role", u."created_at"
         FROM "users" u
         INNER JOIN "auth_user_tenant_memberships" m
           ON m."user_id" = u."id"
          AND m."gym_id" = $2::uuid
          AND (m."branch_id" = $3::uuid OR m."branch_id" IS NULL)
          AND m."role" = $4
          AND m."is_active" = true
          AND m."deleted_at" IS NULL
         WHERE u."id" = $1::uuid
           AND u."is_active" = true
           AND u."deleted_at" IS NULL
         LIMIT 1`,
        [userId, gymId, branchId, UserRole.MANAGER],
      ),
    )) as RawManagerProfileRow[];

    return rows[0] ?? null;
  }

  /** Fetches internal password_hash solely for constant-time verification (NEVER serialize). */
  async findCredentialsByUserAndScope(
    userId: string,
    gymId: string,
    branchId: string,
  ): Promise<RawManagerCredentialRow | null> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await this.withRunner(ds, (query) =>
      query(
        `SELECT u."id", u."password_hash"
         FROM "users" u
         INNER JOIN "auth_user_tenant_memberships" m
           ON m."user_id" = u."id"
          AND m."gym_id" = $2::uuid
          AND (m."branch_id" = $3::uuid OR m."branch_id" IS NULL)
          AND m."role" = $4
          AND m."is_active" = true
          AND m."deleted_at" IS NULL
         WHERE u."id" = $1::uuid
           AND u."is_active" = true
           AND u."deleted_at" IS NULL
         LIMIT 1`,
        [userId, gymId, branchId, UserRole.MANAGER],
      ),
    )) as RawManagerCredentialRow[];

    return rows[0] ?? null;
  }

  /** Fetches authoritative branch display name from TENANT_DB.branches scoped to verified JWT gymId + branchId. */
  async findBranchNameById(gymId: string, branchId: string): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows = (await this.withRunner(ds, (query) =>
      query(
        `SELECT b."name"
         FROM "branches" b
         WHERE b."id" = $1::uuid
           AND b."gym_id" = $2::uuid
           AND b."deleted_at" IS NULL
         LIMIT 1`,
        [branchId, gymId],
      ),
    )) as RawManagerBranchRow[];

    return rows[0]?.name ?? '';
  }
}
