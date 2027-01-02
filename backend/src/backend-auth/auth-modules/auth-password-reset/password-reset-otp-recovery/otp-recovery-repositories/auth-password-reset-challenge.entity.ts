// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.auth_password_reset_challenges (durable OTP & grant persistence — Rules 03, 29, 39A, 58).
// FLOW: AuthPasswordResetRead/WriteRepository -> AuthPasswordResetChallengeEntity -> MASTER_DB.auth_password_reset_challenges.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Stores strictly SHA-256 digests of OTP codes and short-lived reset tokens — never plaintext secrets. */
@Entity({ name: 'auth_password_reset_challenges' })
export class AuthPasswordResetChallengeEntity extends BaseMasterEntity {
  @Column({
    name: 'user_id',
    type: 'uuid',
    comment: 'FK to MASTER_DB.users.id owning this reset challenge.',
  })
  userId!: string;

  @Column({
    name: 'email_hash',
    type: 'varchar',
    length: 64,
    comment: 'SHA-256 hex digest of normalized lowercase email (avoids plaintext PII index).',
  })
  emailHash!: string;

  @Column({
    name: 'otp_hash',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: 'SHA-256 hex digest of email:otpCode; cleared immediately upon OTP verification.',
  })
  otpHash!: string | null;

  @Column({
    name: 'reset_token_hash',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: 'SHA-256 hex digest of email:resetToken; set strictly after OTP verification.',
  })
  resetTokenHash!: string | null;

  @Column({
    name: 'attempts',
    type: 'integer',
    default: 0,
    comment: 'Failed OTP verification counter capped at MAX_OTP_ATTEMPTS (5).',
  })
  attempts!: number;

  @Column({
    name: 'expires_at',
    type: 'timestamptz',
    comment: 'UTC expiry timestamp for the active OTP or reset grant phase.',
  })
  expiresAt!: Date;

  @Column({
    name: 'consumed_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC timestamp when superseded, exhausted, or consumed (single-use enforcement).',
  })
  consumedAt!: Date | null;
}
