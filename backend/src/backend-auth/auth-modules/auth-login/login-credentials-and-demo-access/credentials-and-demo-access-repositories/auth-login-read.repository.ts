// RESPONSIBILITY: Parameterized read repository loading user credentials and active memberships (Rules 0G, 7, 29, 56).
// FLOW: AuthLoginOrchestratorService -> AuthLoginReadRepository -> MASTER_DB.users + auth_user_tenant_memberships.

import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { AuthUserTenantMembershipEntity } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-user-tenant-membership.entity';
import { AuthUserEntity } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-repositories/auth-user.entity';

import type { AuthUserCredentialRecord } from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-types/auth-login-credentials-and-demo-access.types';

/** Read-only repository fetching normalized user credentials and active workspace bindings. */
@Injectable()
export class AuthLoginReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Finds a non-deleted user and active tenant memberships by normalized email (returns null if absent). */
  async findCredentialsByEmail(email: string): Promise<AuthUserCredentialRecord | null> {
    const dataSource = await this.masterDb.getDataSource();
    const userRepo = dataSource.getRepository(AuthUserEntity);
    const membershipRepo = dataSource.getRepository(AuthUserTenantMembershipEntity);

    const user = await userRepo.findOne({ where: { email, deletedAt: IsNull() } });
    if (!user) {
      return null;
    }

    const memberships = await membershipRepo.find({
      where: { userId: user.id, isActive: true, deletedAt: IsNull() },
      order: { isPrimary: 'DESC', createdAt: 'ASC' },
    });

    return {
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      fullName: user.fullName,
      mfaEnabled: Boolean(user.mfaEnabled),
      mfaSecretEncrypted: user.mfaSecretEncrypted ?? null,
      isActive: user.isActive,
      memberships: memberships.map((m) => ({
        membershipId: m.id,
        userId: m.userId,
        gymId: m.gymId,
        branchId: m.branchId,
        role: m.role,
        permVersion: m.permVersion,
        isPrimary: m.isPrimary,
      })),
    };
  }

  /** Checks whether an existing device session is still active via local parameterized SQL (zero sibling imports). */
  async isSessionActive(sessionId: string): Promise<boolean> {
    const dataSource = await this.masterDb.getDataSource();
    const rows = (await dataSource.query(
      `SELECT "revoked_at" FROM "auth_device_sessions"
       WHERE "id" = $1 AND "deleted_at" IS NULL LIMIT 1`,
      [sessionId],
    )) as Array<{ revoked_at: Date | null }>;
    return rows.length === 1 && rows[0]?.revoked_at === null;
  }

  /** Verifies that a tenant gym exists, is not soft-deleted, and has active access & subscription status (BUG-0286). */
  async isTenantGymActive(gymId: string): Promise<boolean> {
    const dataSource = await this.masterDb.getDataSource();
    const rows = (await dataSource.query(
      `SELECT 1 FROM "platform_gyms"
       WHERE "id" = $1::uuid
         AND "deleted_at" IS NULL
         AND "access_status" = 'ACTIVE'
         AND "subscription_state" IN ('ACTIVE', 'TRIAL')
       LIMIT 1`,
      [gymId],
    )) as unknown[];
    return Array.isArray(rows) && rows.length > 0;
  }
}
