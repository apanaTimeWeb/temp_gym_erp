// RESPONSIBILITY: Read-only repository querying MASTER_DB.users/memberships and TENANT_DB.branches (Rules 7, 35, 39A, 39B).
// FLOW: Services -> ReadRepository -> MASTER_DB / TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  AdminProfileCredentialRow,
  AdminProfileRawRow,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-types/admin-profile-overview.types';

/** Read repository enforcing strict ADMIN + gym_id membership scope and zero credential serialization. */
@Injectable()
export class AdminProfileOverviewReadRepository {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly tenantDbManager: TenantDataSourceManagerService,
  ) {}

  async findProfileByUserAndGym(userId: string, gymId: string): Promise<AdminProfileRawRow | null> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const row = extractReturningRows<Record<string, unknown>>(
        await runner.query(
          `SELECT u."id", u."full_name", u."email", u."phone", u."created_at", m."role"::text AS "role", m."branch_id"
           FROM "users" u
           INNER JOIN "auth_user_tenant_memberships" m
             ON m."user_id" = u."id"
            AND m."gym_id" = $2::uuid
            AND m."role" = 'ADMIN'::"auth_user_role_enum"
            AND m."is_active" = true
            AND m."deleted_at" IS NULL
           WHERE u."id" = $1::uuid AND u."is_active" = true AND u."deleted_at" IS NULL
           LIMIT 1`,
          [userId, gymId],
        ),
      )[0];
      if (!row) return null;
      return {
        id: String(row['id'] ?? ''),
        fullName: String(row['full_name'] ?? ''),
        email: String(row['email'] ?? ''),
        phone: (row['phone'] as string | null) ?? null,
        role: String(row['role'] ?? 'ADMIN'),
        branchId: (row['branch_id'] as string | null) ?? null,
        createdAt: row['created_at'] as Date | string,
      };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Internal password_hash lookup strictly for constant-time verification (NEVER serialize). */
  async findCredentialsByUserAndGym(userId: string, gymId: string): Promise<AdminProfileCredentialRow | null> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const row = extractReturningRows<{ id: string; password_hash: string }>(
        await runner.query(
          `SELECT u."id", u."password_hash"
           FROM "users" u
           INNER JOIN "auth_user_tenant_memberships" m
             ON m."user_id" = u."id"
            AND m."gym_id" = $2::uuid
            AND m."role" = 'ADMIN'::"auth_user_role_enum"
            AND m."is_active" = true
            AND m."deleted_at" IS NULL
           WHERE u."id" = $1::uuid AND u."is_active" = true AND u."deleted_at" IS NULL
           LIMIT 1`,
          [userId, gymId],
        ),
      )[0];
      if (!row) return null;
      return { id: row.id, passwordHash: row.password_hash };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Logical cross-DB lookup of branch display name from TENANT_DB.branches (no cross-DB FK). */
  async findBranchName(gymId: string, branchId: string | null): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const row = branchId
        ? extractReturningRows<{ name: string }>(
            await runner.query(
              `SELECT "name" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
              [gymId, branchId],
            ),
          )[0]
        : extractReturningRows<{ name: string }>(
            await runner.query(
              `SELECT "name" FROM "branches" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "is_primary" DESC, "created_at" ASC LIMIT 1`,
              [gymId],
            ),
          )[0];
      return row?.name ?? '';
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
