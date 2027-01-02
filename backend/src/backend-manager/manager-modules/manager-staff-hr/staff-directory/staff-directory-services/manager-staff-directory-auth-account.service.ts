// RESPONSIBILITY: Provisions and synchronizes MASTER_DB login accounts for Manager-managed branch staff (Rules 8A, 39, 52, 83).
// FLOW: ManagerStaffDirectoryOrchestratorService -> AuthAccountService -> MASTER_DB (users, auth_user_tenant_memberships, sessions).

import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';

import { BadRequestException, ConflictException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { normalizeEmail, sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

const scrypt = promisify(scryptCallback);
const SCRYPT_KEY_LENGTH = 64;

const MANAGER_ROLE_ALIASES = new Set(['MANAGER', 'BRANCH MANAGER', 'GYM MANAGER']);
const TRAINER_ROLE_ALIASES = new Set([
  'TRAINER',
  'GENERAL TRAINER',
  'PERSONAL TRAINER',
  'GROUP CLASS INSTRUCTOR',
  'GYM TRAINER',
  'SENIOR TRAINER',
  'FITNESS TRAINER',
]);

/** Result returned after creating a MASTER_DB login user and branch membership. */
export interface ProvisionedBranchStaffAccount {
  readonly userId: string;
  readonly role: UserRole;
  readonly membershipId: string;
}

/** Manages cross-DB MASTER_DB accounts for Manager HR staff (strictly MANAGER/TRAINER, zero ADMIN escalation). */
@Injectable()
export class ManagerStaffDirectoryAuthAccountService {
  private readonly logger = new Logger(ManagerStaffDirectoryAuthAccountService.name);

  constructor(@Optional() private readonly masterDb?: MasterDataSourceProvider) {}

  /** Maps role label strictly to MANAGER or TRAINER (returns null for non-login roles). */
  resolveLoginRole(rawRole: string): UserRole | null {
    const normalized = rawRole.trim().toUpperCase();
    if (MANAGER_ROLE_ALIASES.has(normalized)) return UserRole.MANAGER;
    if (TRAINER_ROLE_ALIASES.has(normalized)) return UserRole.TRAINER;
    return null;
  }

  /** Requires a login-eligible non-admin role or throws 400. */
  requireLoginRole(rawRole: string): UserRole {
    const role = this.resolveLoginRole(rawRole);
    if (!role) {
      throw new BadRequestException({
        message: `Role "${sanitizePlainText(rawRole)}" does not support login accounts. Use Manager or Trainer.`,
        error: 'VALIDATION_ERROR',
        errorCode: 'STAFF.LOGIN_ROLE.UNSUPPORTED',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    return role;
  }

  /** Hashes a password in the exact `scrypt$salt$hash` format verified by auth-login. */
  async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('base64');
    const derived = (await scrypt(password, salt, SCRYPT_KEY_LENGTH)) as Buffer;
    return `scrypt$${salt}$${derived.toString('base64')}`;
  }

  /** Provisions MASTER_DB.users and branch-scoped membership atomically (never clobbers existing email). */
  async provisionLoginAccount(input: {
    gymId: string;
    branchId: string;
    email: string;
    fullName: string;
    roleCode: string;
    password: string;
    isActive: boolean;
  }): Promise<ProvisionedBranchStaffAccount | null> {
    if (!this.masterDb) return null;
    const role = this.requireLoginRole(input.roleCode);
    const email = normalizeEmail(input.email);
    const fullName = sanitizePlainText(input.fullName);
    const passwordHash = await this.hashPassword(input.password);
    const mds = await this.masterDb.getDataSource();

    return mds.transaction(async (manager) => {
      const existing = (await manager.query(
        `SELECT "id" FROM "users" WHERE LOWER("email") = LOWER($1) AND "deleted_at" IS NULL LIMIT 1`,
        [email],
      )) as Array<{ id: string }>;
      if (existing.length > 0) {
        throw new ConflictException({
          message: 'A login account with this email already exists.',
          error: 'CONFLICT',
          errorCode: 'STAFF.LOGIN_EMAIL.DUPLICATE',
          statusCode: HttpStatus.CONFLICT,
        });
      }
      const userId = generateUuidV4();
      const membershipId = generateUuidV4();
      await manager.query(
        `INSERT INTO "users" ("id", "email", "password_hash", "full_name", "is_active", "mfa_enabled")
         VALUES ($1::uuid, LOWER($2), $3, $4, $5::boolean, false)`,
        [userId, email, passwordHash, fullName, input.isActive],
      );
      await manager.query(
        `INSERT INTO "auth_user_tenant_memberships"
           ("id", "user_id", "gym_id", "branch_id", "role", "perm_version", "is_primary", "is_active")
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, 1, true, $6::boolean)`,
        [membershipId, userId, input.gymId, input.branchId, role, input.isActive],
      );
      return { userId, role, membershipId };
    });
  }

  /** Compensates a freshly provisioned MASTER_DB login if TENANT_DB commit fails (Rule 8A). */
  async rollbackProvisionedAccount(account: ProvisionedBranchStaffAccount | null): Promise<void> {
    if (!account || !this.masterDb) return;
    try {
      const mds = await this.masterDb.getDataSource();
      await mds.transaction(async (manager) => {
        await manager.query(`DELETE FROM "auth_user_tenant_memberships" WHERE "id" = $1::uuid`, [account.membershipId]);
        await manager.query(`DELETE FROM "users" WHERE "id" = $1::uuid`, [account.userId]);
      });
    } catch (err) {
      this.logger.error(`Saga rollback failed for userId=${account.userId}: ${err instanceof Error ? err.message : 'unknown'}`);
    }
  }

  /** Synchronizes role/active/password updates onto the linked MASTER_DB login and revokes sessions when required. */
  async syncMembershipOnUpdate(input: {
    userId: string;
    gymId: string;
    roleCode?: string;
    isActive?: boolean;
    temporaryPassword?: string;
  }): Promise<void> {
    if (!this.masterDb) return;
    const role = input.roleCode !== undefined ? this.resolveLoginRole(input.roleCode) : null;
    if (input.temporaryPassword && input.roleCode !== undefined && !role) {
      this.requireLoginRole(input.roleCode);
    }
    const passwordHash = input.temporaryPassword ? await this.hashPassword(input.temporaryPassword) : null;
    const mds = await this.masterDb.getDataSource();
    await mds.transaction(async (manager) => {
      await manager.query(
        `UPDATE "auth_user_tenant_memberships"
         SET "role" = COALESCE($3::auth_user_role_enum, "role"),
             "is_active" = COALESCE($4::boolean, "is_active"),
             "perm_version" = "perm_version" + 1,
             "updated_at" = now()
         WHERE "user_id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL`,
        [input.userId, input.gymId, role, input.isActive ?? null],
      );
      if (passwordHash) {
        await manager.query(
          `UPDATE "users" SET "password_hash" = $2, "updated_at" = now() WHERE "id" = $1::uuid AND "deleted_at" IS NULL`,
          [input.userId, passwordHash],
        );
      }
      if (input.isActive === false || passwordHash) {
        await this.revokeUserSessions(manager, input.userId);
      }
    });
  }

  /** Deactivates membership and revokes active sessions on staff removal. */
  async deactivateMembership(gymId: string, userId: string): Promise<void> {
    if (!this.masterDb) return;
    const mds = await this.masterDb.getDataSource();
    await mds.transaction(async (manager) => {
      await manager.query(
        `UPDATE "auth_user_tenant_memberships"
         SET "is_active" = false, "deleted_at" = now(), "perm_version" = "perm_version" + 1, "updated_at" = now()
         WHERE "gym_id" = $1::uuid AND "user_id" = $2::uuid AND "deleted_at" IS NULL`,
        [gymId, userId],
      );
      await this.revokeUserSessions(manager, userId);
    });
  }

  private async revokeUserSessions(
    manager: { query: (sql: string, params?: unknown[]) => Promise<unknown> },
    userId: string,
  ): Promise<void> {
    await manager.query(
      `UPDATE "auth_refresh_tokens"
       SET "rotated_at" = COALESCE("rotated_at", now())
       WHERE "session_id" IN (SELECT "id" FROM "auth_device_sessions" WHERE "user_id" = $1::uuid)
         AND "rotated_at" IS NULL`,
      [userId],
    );
    await manager.query(
      `UPDATE "auth_device_sessions"
       SET "revoked_at" = COALESCE("revoked_at", now()), "updated_at" = now()
       WHERE "user_id" = $1::uuid AND "revoked_at" IS NULL`,
      [userId],
    );
  }
}
