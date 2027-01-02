// RESPONSIBILITY: Manages authenticated TOTP MFA enrollment, activation, and verified disabling with AES-256-GCM encrypted secret storage (Rule 53).
// FLOW: AuthSessionCommandController -> AuthSessionMfaService -> AesEncryptionService + MASTER_DB.users.

import { BadRequestException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';

import { buildOtpAuthUri, generateTotpSecret, verifyTotpCode } from '@/core/utils/totp.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

export class AuthMfaVerifyDto {
  @ApiProperty({ example: '123456', description: '6-digit TOTP code from authenticator app.' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/^\d{6}$/, { message: 'totpCode must be a 6-digit numeric code.' })
  totpCode!: string;
}

interface MfaUserRow {
  id: string;
  email: string;
  mfa_enabled: boolean;
  mfa_secret_encrypted: string | null;
}

/** Provides zero-lockout RFC 6238 TOTP MFA management for any authenticated user role. */
@Injectable()
export class AuthSessionMfaService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly encryption: AesEncryptionService,
  ) {}

  /** Generates and stores a pending AES-256-GCM encrypted TOTP secret (`mfa_enabled` remains false until confirmed). */
  async enroll(actor: AuthenticatedActor): Promise<{ secret: string; otpauthUri: string; mfaEnabled: boolean }> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await ds.query(
      `SELECT "id", "email", "mfa_enabled", "mfa_secret_encrypted" FROM "users" WHERE "id" = $1::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [actor.userId],
    )) as MfaUserRow[];
    const user = rows[0];
    if (!user) {
      throw new UnauthorizedException({
        message: 'User account not found.',
        error: 'UNAUTHORIZED',
        errorCode: 'AUTH.USER.NOT_FOUND',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }
    const secret = generateTotpSecret();
    const encrypted = this.encryption.encrypt(secret);
    await ds.query(
      `UPDATE "users" SET "mfa_secret_encrypted" = $1, "updated_at" = now() WHERE "id" = $2::uuid`,
      [encrypted, actor.userId],
    );
    return {
      secret,
      otpauthUri: buildOtpAuthUri('SmartGym360', user.email, secret),
      mfaEnabled: Boolean(user.mfa_enabled),
    };
  }

  /** Verifies the pending TOTP code and enables `mfa_enabled = true`. */
  async enable(actor: AuthenticatedActor, totpCode: string): Promise<{ mfaEnabled: true }> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await ds.query(
      `SELECT "id", "email", "mfa_enabled", "mfa_secret_encrypted" FROM "users" WHERE "id" = $1::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [actor.userId],
    )) as MfaUserRow[];
    const user = rows[0];
    if (!user?.mfa_secret_encrypted) {
      throw new BadRequestException({
        message: 'Start MFA enrollment before enabling 2FA.',
        error: 'BAD_REQUEST',
        errorCode: 'AUTH.MFA.NOT_ENROLLED',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    const secret = this.encryption.decrypt(user.mfa_secret_encrypted);
    if (!verifyTotpCode(secret, totpCode)) {
      throw new UnauthorizedException({
        message: 'Invalid verification code.',
        error: 'UNAUTHORIZED',
        errorCode: 'AUTH.MFA.INVALID_CODE',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }
    await ds.query(
      `UPDATE "users" SET "mfa_enabled" = true, "updated_at" = now() WHERE "id" = $1::uuid`,
      [actor.userId],
    );
    return { mfaEnabled: true };
  }

  /** Disables MFA only after verifying the caller's active TOTP code (protects against stolen session tokens). */
  async disable(actor: AuthenticatedActor, totpCode: string): Promise<{ mfaEnabled: false }> {
    const ds = await this.masterDb.getDataSource();
    const rows = (await ds.query(
      `SELECT "id", "email", "mfa_enabled", "mfa_secret_encrypted" FROM "users" WHERE "id" = $1::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [actor.userId],
    )) as MfaUserRow[];
    const user = rows[0];
    if (!user?.mfa_enabled || !user.mfa_secret_encrypted) {
      return { mfaEnabled: false };
    }
    const secret = this.encryption.decrypt(user.mfa_secret_encrypted);
    if (!verifyTotpCode(secret, totpCode)) {
      throw new UnauthorizedException({
        message: 'Invalid verification code.',
        error: 'UNAUTHORIZED',
        errorCode: 'AUTH.MFA.INVALID_CODE',
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }
    await ds.query(
      `UPDATE "users" SET "mfa_enabled" = false, "mfa_secret_encrypted" = NULL, "updated_at" = now() WHERE "id" = $1::uuid`,
      [actor.userId],
    );
    return { mfaEnabled: false };
  }
}
