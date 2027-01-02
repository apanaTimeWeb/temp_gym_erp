// RESPONSIBILITY: Executes parameterized MASTER_DB reads for active reset users and latest challenges (Rules 0A.2, 34, 92).
// FLOW: AuthPasswordResetOrchestratorService -> AuthPasswordResetReadRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import type {
  ActiveResetUserRow,
  PasswordResetChallengeRow,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-types/auth-password-reset-otp-recovery.types';
import type { DataSource, EntityManager } from 'typeorm';

interface RawChallengeRow {
  id: string;
  user_id: string;
  email_hash: string;
  otp_hash: string | null;
  reset_token_hash: string | null;
  attempts: number;
  expires_at: Date | string;
  consumed_at: Date | string | null;
}

function mapChallengeRow(row: RawChallengeRow): PasswordResetChallengeRow {
  return {
    id: row.id,
    userId: row.user_id,
    emailHash: row.email_hash,
    otpHash: row.otp_hash,
    resetTokenHash: row.reset_token_hash,
    attempts: Number(row.attempts),
    expiresAt: row.expires_at instanceof Date ? row.expires_at : new Date(row.expires_at),
    consumedAt: row.consumed_at
      ? row.consumed_at instanceof Date
        ? row.consumed_at
        : new Date(row.consumed_at)
      : null,
  };
}

/** Read-only repository isolating SQL queries away from services (Rule 0A.2 & Rule 34). */
@Injectable()
export class AuthPasswordResetReadRepository {
  /** Finds an active non-deleted MASTER_DB user by normalized lowercase email. */
  async findActiveUserByEmail(
    dataSource: DataSource,
    normalizedEmail: string,
  ): Promise<ActiveResetUserRow | null> {
    const rows = (await dataSource.query(
      `SELECT "id", "email"
       FROM "users"
       WHERE LOWER("email") = $1 AND "is_active" = true AND "deleted_at" IS NULL
       LIMIT 1`,
      [normalizedEmail],
    )) as ActiveResetUserRow[];
    return rows[0] ?? null;
  }

  /** Locks and loads the newest unconsumed OTP challenge for an email hash. */
  async findLatestOtpChallengeForUpdate(
    manager: EntityManager,
    emailHash: string,
  ): Promise<PasswordResetChallengeRow | null> {
    const rows = (await manager.query(
      `SELECT "id", "user_id", "email_hash", "otp_hash", "reset_token_hash", "attempts", "expires_at", "consumed_at"
       FROM "auth_password_reset_challenges"
       WHERE "email_hash" = $1
         AND "otp_hash" IS NOT NULL
         AND "consumed_at" IS NULL
         AND "deleted_at" IS NULL
       ORDER BY "created_at" DESC
       LIMIT 1
       FOR UPDATE`,
      [emailHash],
    )) as RawChallengeRow[];
    return rows[0] ? mapChallengeRow(rows[0]) : null;
  }

  /** Locks and loads the newest unconsumed verified reset grant for an email hash. */
  async findLatestResetGrantForUpdate(
    manager: EntityManager,
    emailHash: string,
  ): Promise<PasswordResetChallengeRow | null> {
    const rows = (await manager.query(
      `SELECT "id", "user_id", "email_hash", "otp_hash", "reset_token_hash", "attempts", "expires_at", "consumed_at"
       FROM "auth_password_reset_challenges"
       WHERE "email_hash" = $1
         AND "reset_token_hash" IS NOT NULL
         AND "consumed_at" IS NULL
         AND "deleted_at" IS NULL
       ORDER BY "created_at" DESC
       LIMIT 1
       FOR UPDATE`,
      [emailHash],
    )) as RawChallengeRow[];
    return rows[0] ? mapChallengeRow(rows[0]) : null;
  }
}
