// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.auth_refresh_tokens (hashed tokens ONLY — Rule 52).
// FLOW: Refresh rotation service -> AuthRefreshTokenEntity -> MASTER_DB.auth_refresh_tokens.

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/** Stores strictly SHA-256 hashes of rotating refresh tokens — never plaintext tokens (Rule 52). */
@Entity({ name: 'auth_refresh_tokens' })
export class AuthRefreshTokenEntity extends BaseImmutableEntity {
  @Column({ name: 'session_id', type: 'uuid', comment: 'FK to MASTER_DB.auth_device_sessions.id.' })
  sessionId!: string;

  @Column({
    name: 'token_family_id',
    type: 'uuid',
    comment: 'Token family UUID for breach-containment revocation.',
  })
  tokenFamilyId!: string;

  @Column({
    name: 'token_hash',
    type: 'varchar',
    length: 64,
    comment: 'SHA-256 hex digest of refresh token (Rule 52).',
  })
  tokenHash!: string;

  @Column({
    name: 'expires_at',
    type: 'timestamptz',
    comment: 'UTC expiry timestamp of this token.',
  })
  expiresAt!: Date;

  @Column({
    name: 'rotated_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'Set when rotated to a successor token.',
  })
  rotatedAt!: Date | null;

  @Column({
    name: 'reused_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'Set if an already-rotated token was replayed.',
  })
  reusedAt!: Date | null;
}
